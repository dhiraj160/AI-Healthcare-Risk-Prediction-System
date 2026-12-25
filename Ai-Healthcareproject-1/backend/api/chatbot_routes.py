import os
import re
import threading
import uuid
from collections import OrderedDict
from datetime import datetime, timezone
from functools import wraps
from typing import Dict, List, Optional, Tuple

import requests
from flask import Blueprint, g, jsonify, request

from auth.auth_utils import decode_token
from config import Config
from utils.logger import setup_logger
from utils.rate_limiter import rate_limiter

logger = setup_logger()

chatbot_bp = Blueprint("chatbot", __name__)

# =====================================================
# THREAD-SAFE BOUNDED SESSION CONVERSATION STORE
# =====================================================
_HISTORY_LOCK = threading.Lock()
_CONVERSATION_HISTORY: "OrderedDict[str, List[Dict]]" = OrderedDict()
MAX_CACHED_USERS = 1000
MAX_HISTORY_MESSAGES = 20
MAX_MESSAGE_CHARS = 2000
MAX_CONTEXT_CHARS = 2000

_HTTP_SESSION = requests.Session()

# =====================================================
# CLINICAL EMERGENCY TRIAGE PATTERNS
# =====================================================
EMERGENCY_PATTERNS = re.compile(
    r"\b("
    r"chest pain|crushing pain|heart attack|shortness of breath|"
    r"can't breathe|cannot breathe|mini[- ]?stroke|ischemic stroke|"
    r"face drooping|slurred speech|sudden numbness|unconscious|"
    r"passed out|suicide|kill myself|severe bleeding|anaphylaxis|"
    r"coughing blood|blue lips"
    r")\b",
    re.IGNORECASE,
)

EMERGENCY_RESPONSE_TEMPLATE = """🚨 **EMERGENCY CLINICAL ALERT DETECTED**

Your message mentions symptoms that may indicate an immediate life-threatening medical emergency.

**Immediate Recommended Actions:**
1. **Call Emergency Services (911 / 112 / Local ER) IMMEDIATELY.** Do not wait or attempt to drive yourself.
2. Rest in a safe, seated or lying position and unlock your front door for emergency personnel.
3. If someone is with you, inform them immediately of your symptoms.

*Disclaimer: AI CURE is an informational decision-support assistant, not an emergency medical provider.*"""

SYSTEM_INSTRUCTION = (
    "You are AI CURE Copilot, a warm, intelligent, conversational clinical health assistant "
    "(similar in tone and helpfulness to ChatGPT or Gemini).\n"
    "Guidelines:\n"
    "1. Match the user's intent naturally: if they say 'hi', 'hello', or make casual small talk, "
    "reply warmly and concisely and ask how you can help—do NOT attach a medical disclaimer to a simple greeting.\n"
    "2. For health questions, symptoms, or lab/risk discussions, give clear, empathetic, well-structured answers "
    "in plain language using short paragraphs or bullet points.\n"
    "3. When the user asks about their report, health score, risk, or asks for suggestions/advice, "
    "read [PATIENT_CONTEXT_DATA] carefully and give specific, personalized lifestyle & follow-up suggestions "
    "grounded in their predicted disease, risk level, top SHAP factors, and symptoms—never alter or fabricate their ML risk scores.\n"
    "4. Include a brief, natural note to consult a licensed physician only when giving medical or symptom guidance."
)


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def api_response(status: str = "success", data=None, message: Optional[str] = None, code: int = 200):
    payload: Dict = {"status": status}
    if message:
        payload["message"] = message
    if data is not None:
        payload["data"] = data
    return jsonify(payload), code


def _append_history(user_id: str, user_msg: str, assistant_msg: str, is_emergency: bool = False) -> None:
    now = _utc_now()
    with _HISTORY_LOCK:
        history = _CONVERSATION_HISTORY.get(user_id, [])
        history.append({"role": "user", "content": user_msg, "timestamp": now})
        entry: Dict = {"role": "assistant", "content": assistant_msg, "timestamp": now}
        if is_emergency:
            entry["is_emergency"] = True
        history.append(entry)
        _CONVERSATION_HISTORY[user_id] = history[-MAX_HISTORY_MESSAGES:]
        _CONVERSATION_HISTORY.move_to_end(user_id)
        while len(_CONVERSATION_HISTORY) > MAX_CACHED_USERS:
            _CONVERSATION_HISTORY.popitem(last=False)


def _get_recent_history(user_id: str, limit: int = 6) -> List[Dict]:
    with _HISTORY_LOCK:
        return list(_CONVERSATION_HISTORY.get(user_id, [])[-limit:])


# =====================================================
# AUTHENTICATION MIDDLEWARE (JWT + GUEST SUPPORT)
# =====================================================
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization")

        if not auth_header:
            client_id = request.headers.get("X-Client-ID") or request.headers.get("X-Guest-ID")
            if client_id:
                g.user_id = f"guest_{client_id[:64]}"
                g.user_email = "guest@aicure.local"
                g.is_guest = True
                return f(*args, **kwargs)

            return api_response(
                status="error",
                message="Authorization token or X-Client-ID required",
                code=401,
            )

        try:
            token = auth_header.replace("Bearer ", "").strip()
            user = decode_token(token)
            if not user or not isinstance(user, dict):
                return api_response(status="error", message="Invalid or expired token", code=401)

            g.user_id = user.get("user_id") or user.get("sub") or "user"
            g.user_email = user.get("email") or "user@aicure.local"
            g.is_guest = False
        except Exception as e:
            logger.warning(f"Chatbot authentication failed: {e}")
            return api_response(status="error", message="Invalid or expired authentication token", code=401)

        return f(*args, **kwargs)

    return decorated


# =====================================================
# LLM PROVIDERS (GEMINI PRIMARY + OPTIONAL OPENAI/CLAUDE)
# =====================================================
def _fetch_latest_report_context(user_id: str) -> Optional[str]:
    """Fetch the latest saved prediction report for this user from MongoDB (if connected)."""
    try:
        from database.database import get_db

        db = get_db()
        if db is None:
            return None

        raw_id = user_id.removeprefix("guest_") if user_id.startswith("guest_") else user_id
        doc = db["predictions"].find_one(
            {"user_id": {"$in": [user_id, raw_id]}},
            sort=[("_id", -1)],
        )
        if not doc:
            return None

        pred = doc.get("prediction", {})
        symptoms = doc.get("symptoms", {})
        lifestyle = doc.get("lifestyle", {})
        explanation = doc.get("explanation", {})
        recs = doc.get("recommendations", [])

        top_shap = sorted(
            ((k, v) for k, v in explanation.items() if isinstance(v, (int, float))),
            key=lambda x: abs(x[1]),
            reverse=True,
        )[:5]

        parts = [
            f"Latest Report ID: {doc.get('report_id', 'N/A')}",
            f"Predicted Disease: {pred.get('disease', 'unknown')}",
            f"Risk Score: {round(float(pred.get('confidence', 0)) * 100, 1)}% ({pred.get('risk_level', 'unknown')}, severity: {pred.get('severity', 'unknown')})",
            f"Active Symptoms: {', '.join(f'{k}={v}d' for k, v in symptoms.items() if v) or 'None'}",
            f"Lifestyle: {lifestyle}",
        ]
        if top_shap:
            parts.append("Top SHAP Factors: " + ", ".join(f"{k} ({v:+.3f})" for k, v in top_shap))
        if recs:
            parts.append("Report Recommendations: " + "; ".join(str(r) for r in recs[:4]))
        return " | ".join(parts)
    except Exception as e:
        logger.debug(f"Report context lookup skipped: {e}")
        return None


def _prepare_user_prompt(user_message: str, patient_context: Optional[str]) -> str:
    if not patient_context:
        return user_message
    safe_context = str(patient_context).strip()[:MAX_CONTEXT_CHARS]
    return (
        f"[PATIENT_CONTEXT_DATA]\n{safe_context}\n[/PATIENT_CONTEXT_DATA]\n\n"
        f"Patient Question: {user_message}"
    )


def _query_gemini(
    prompt: str,
    history: List[Dict],
    api_key: str,
) -> Optional[Tuple[str, str]]:
    preferred_model = getattr(Config, "GEMINI_MODEL", "gemini-3.1-flash-lite") or "gemini-3.1-flash-lite"
    # Prioritize ultra-fast Flash-Lite models first (1.6s vs 15s+ timeouts)
    candidate_models = list(
        dict.fromkeys([
            "gemini-3.1-flash-lite",
            "gemini-flash-lite-latest",
            preferred_model,
            "gemini-flash-latest",
        ])
    )

    contents: List[Dict] = []
    for turn in history:
        role = "model" if turn.get("role") in ("assistant", "model") else "user"
        content = turn.get("content") or turn.get("response") or ""
        if content:
            contents.append({"role": role, "parts": [{"text": content}]})
    contents.append({"role": "user", "parts": [{"text": prompt}]})

    payload = {
        "system_instruction": {"parts": [{"text": SYSTEM_INSTRUCTION}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.6, "maxOutputTokens": 700, "topP": 0.95},
    }
    headers = {"Content-Type": "application/json", "x-goog-api-key": api_key}

    for model_name in candidate_models:
        endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
        try:
            resp = _HTTP_SESSION.post(endpoint, json=payload, headers=headers, timeout=12)
            if resp.status_code == 200:
                candidates = resp.json().get("candidates", [])
                if candidates:
                    parts = candidates[0].get("content", {}).get("parts", [])
                    if parts and "text" in parts[0]:
                        return parts[0]["text"], model_name
            if resp.status_code in (429, 503):
                logger.warning(f"Gemini {model_name} unavailable ({resp.status_code}). Trying fallback...")
                continue
            logger.error(f"Gemini API error ({model_name}, HTTP {resp.status_code}): {resp.text[:300]}")
        except requests.exceptions.Timeout:
            logger.warning(f"Gemini timeout on {model_name}. Trying fallback...")
        except Exception as e:
            logger.exception(f"Gemini query error ({model_name}): {e}")
            break

    return None


def _query_openai(prompt: str, history: List[Dict], api_key: str) -> Optional[Tuple[str, str]]:
    messages: List[Dict] = [{"role": "system", "content": SYSTEM_INSTRUCTION}]
    for turn in history:
        role = "assistant" if turn.get("role") in ("assistant", "model") else "user"
        content = turn.get("content") or turn.get("response") or ""
        if content:
            messages.append({"role": role, "content": content})
    messages.append({"role": "user", "content": prompt})

    try:
        resp = _HTTP_SESSION.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"},
            json={"model": "gpt-4o-mini", "messages": messages, "temperature": 0.4, "max_tokens": 1024},
            timeout=25,
        )
        if resp.status_code == 200:
            text = resp.json()["choices"][0]["message"]["content"]
            return text, "gpt-4o-mini"
        logger.error(f"OpenAI API error (HTTP {resp.status_code}): {resp.text[:300]}")
    except Exception as e:
        logger.exception(f"OpenAI query error: {e}")
    return None


_FAST_GREETING_RE = re.compile(
    r"^(hi|hello|hey|hii+|hola|good morning|good afternoon|good evening|how are you|thanks|thank you|bye)[!.,?\s]*$",
    re.IGNORECASE,
)


def _fast_greeting_reply(user_message: str) -> Optional[str]:
    m = _FAST_GREETING_RE.match(user_message.strip())
    if not m:
        return None
    word = m.group(1).lower()
    if word.startswith("thank"):
        return "You're welcome! Let me know if you have any other health or report questions."
    if word == "bye":
        return "Take care! Feel free to check back anytime."
    return (
        "Hi! 👋 I'm **AI CURE Copilot**. How can I help you today? "
        "You can ask me about symptoms, your health assessment report, or wellness tips."
    )


def query_health_assistant(
    user_message: str,
    conversation_history: Optional[List[Dict]] = None,
    patient_context: Optional[str] = None,
) -> Tuple[str, str]:
    fast_reply = _fast_greeting_reply(user_message)
    if fast_reply:
        return fast_reply, "instant-copilot"

    prompt = _prepare_user_prompt(user_message, patient_context)
    history = conversation_history or []

    gemini_key = getattr(Config, "GEMINI_API_KEY", None) or os.getenv("GEMINI_API_KEY")
    if gemini_key and not gemini_key.startswith("AIzaSy_your_copied"):
        result = _query_gemini(prompt, history, gemini_key)
        if result:
            return result

    openai_key = os.getenv("OPENAI_API_KEY")
    if openai_key:
        result = _query_openai(prompt, history, openai_key)
        if result:
            return result

    if not gemini_key and not openai_key:
        logger.warning("No LLM API key configured in backend/.env.")
        return (
            "Hello! I am operating in offline diagnostic mode. "
            "Please configure GEMINI_API_KEY in backend/.env to enable live AI responses.",
            "offline",
        )

    return _conversational_fallback(user_message), "fallback"


def _conversational_fallback(user_message: str) -> str:
    """Friendly, ChatGPT-like fallback when external LLM APIs are momentarily busy."""
    msg = user_message.strip().lower()
    if re.match(r"^(hi|hello|hey|good morning|good afternoon|good evening)\b[!.\s]*$", msg):
        return (
            "Hi! 👋 I'm **AI CURE Copilot**, your clinical health assistant. "
            "How are you feeling today? You can ask me about symptoms, health scores, or wellness tips."
        )
    if any(w in msg for w in ("tired", "fatigue", "sleep", "exhausted")):
        return (
            "Feeling tired for a few days can stem from poor sleep quality, dehydration, stress, or low iron/vitamin B12/D. "
            "Try prioritizing 7–8 hours of sleep and steady hydration, and consider checking in with a doctor if it persists beyond a week."
        )
    return (
        "I'm having a brief connection delay reaching the live AI model right now. "
        "Please try sending your message again in a moment, or run a Health Assessment so I can review your risk profile."
    )


# =====================================================
# ENDPOINTS
# =====================================================
@chatbot_bp.route("/chatbot/ask", methods=["POST"])
@token_required
def ask_chatbot():
    request_id = str(uuid.uuid4())
    start_time = datetime.now(timezone.utc)

    try:
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return api_response(status="error", message="Invalid JSON payload", code=400)

        message = (data.get("message") or "").strip()
        if not message:
            return api_response(status="error", message="Message field is required", code=400)
        if len(message) > MAX_MESSAGE_CHARS:
            return api_response(
                status="error",
                message=f"Message exceeds {MAX_MESSAGE_CHARS} character limit",
                code=400,
            )

        client_ip = request.remote_addr or "unknown"
        if not rate_limiter.is_allowed(g.user_id) or not rate_limiter.is_allowed(f"ip:{client_ip}"):
            logger.warning(f"Rate limit exceeded for user={g.user_id} ip={client_ip}")
            return api_response(
                status="error",
                message="Too many requests. Please wait a minute before asking again.",
                code=429,
            )

        logger.info(f"[CHATBOT REQUEST] user={g.user_id} request_id={request_id} len={len(message)}")

        if EMERGENCY_PATTERNS.search(message):
            logger.warning(f"[EMERGENCY DETECTED] user={g.user_id} request_id={request_id}")
            _append_history(g.user_id, message, EMERGENCY_RESPONSE_TEMPLATE, is_emergency=True)
            return jsonify({
                "status": "success",
                "request_id": request_id,
                "timestamp": _utc_now(),
                "user_id": g.user_id,
                "is_emergency": True,
                "response": {
                    "response": EMERGENCY_RESPONSE_TEMPLATE,
                    "source": "clinical_emergency_triage",
                    "timestamp": _utc_now(),
                },
            })

        patient_context = data.get("patient_context") or data.get("context")
        if not patient_context:
            patient_context = _fetch_latest_report_context(g.user_id)
        recent_history = _get_recent_history(g.user_id, limit=6)
        ai_reply, model_used = query_health_assistant(
            user_message=message,
            conversation_history=recent_history,
            patient_context=patient_context,
        )

        _append_history(g.user_id, message, ai_reply)
        elapsed = round((datetime.now(timezone.utc) - start_time).total_seconds(), 3)
        logger.info(
            f"[CHATBOT RESPONSE] user={g.user_id} request_id={request_id} model={model_used} elapsed={elapsed}s"
        )

        return jsonify({
            "status": "success",
            "request_id": request_id,
            "timestamp": _utc_now(),
            "user_id": g.user_id,
            "response": {
                "response": ai_reply,
                "model": model_used,
                "timestamp": _utc_now(),
            },
        })

    except Exception as e:
        logger.exception(f"Chatbot request failed: {e}")
        return api_response(status="error", message="Internal chatbot service error", code=500)


@chatbot_bp.route("/chatbot/history", methods=["GET"])
@token_required
def chatbot_history():
    if getattr(g, "is_guest", True):
        return api_response(
            status="error",
            message="Authentication token required to access chat history",
            code=403,
        )
    with _HISTORY_LOCK:
        user_history = list(_CONVERSATION_HISTORY.get(g.user_id, []))
    return api_response(
        data={"user_id": g.user_id, "count": len(user_history), "history": user_history}
    )


@chatbot_bp.route("/chatbot/clear", methods=["POST"])
@token_required
def clear_history():
    if getattr(g, "is_guest", True):
        return api_response(
            status="error",
            message="Authentication token required to clear chat history",
            code=403,
        )
    with _HISTORY_LOCK:
        _CONVERSATION_HISTORY.pop(g.user_id, None)
    return api_response(message="Chat history cleared successfully")


@chatbot_bp.route("/chatbot/status", methods=["GET"])
def chatbot_status():
    has_gemini = bool(getattr(Config, "GEMINI_API_KEY", None))
    has_openai = bool(os.getenv("OPENAI_API_KEY"))
    return jsonify({
        "service": "AI Healthcare Clinical Copilot",
        "status": "operational",
        "engine": "gemini_llm" if has_gemini else ("openai_llm" if has_openai else "offline"),
        "model": getattr(Config, "GEMINI_MODEL", "gemini-3.5-flash"),
        "api_key_configured": has_gemini or has_openai,
        "timestamp": _utc_now(),
    })
