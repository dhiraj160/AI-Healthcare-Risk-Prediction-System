import os
import time
import secrets
from datetime import datetime, date
from urllib.parse import urlencode
import requests
from bson import ObjectId
from flask import Blueprint, request, jsonify, redirect, make_response
from database.database import users_collection
from auth.auth_utils import verify_password, generate_token, decode_token
from utils.logger import setup_logger

logger = setup_logger()

auth_bp = Blueprint("auth", __name__, url_prefix="/auth")


# ------------------------------
# Utility: Validate login input
# ------------------------------

def validate_login_payload(data):

    if not data:
        return False, "Request body missing"

    email = data.get("email")
    password = data.get("password")

    if not isinstance(email, str) or not email.strip() or len(email) > 254:
        return False, "Valid email is required"

    if not isinstance(password, str) or not password or len(password) > 256:
        return False, "Valid password is required"

    return True, None


# ------------------------------
# Login Route
# ------------------------------

@auth_bp.route("/login", methods=["POST"])
def login():

    try:

        data = request.get_json()

        valid, error = validate_login_payload(data)

        if not valid:
            return jsonify({
                "status": "error",
                "message": error
            }), 400

        email = data.get("email").strip().lower()
        password = data.get("password")

        logger.info("Login attempt received")

        user = users_collection().find_one({"email": email})

        if not user:
            return jsonify({
                "status": "error",
                "message": "Invalid credentials"
            }), 401

        # ------------------------------
        # Password verification (bcrypt)
        # ------------------------------

        stored_password = user.get("password")

        if not isinstance(stored_password, str) or not verify_password(password, stored_password):

            return jsonify({
                "status": "error",
                "message": "Invalid credentials"
            }), 401

        user_id = str(user.get("_id"))
        token = generate_token(user_id)

        response = {
            "status": "success",
            "message": "Login successful",
            "token": token,
            "user": {
                "id": user_id,
                "email": user.get("email")
            }
        }

        logger.info(f"Login successful for {email}")

        return jsonify(response), 200

    except Exception as e:

        logger.exception("Login route failed")

        return jsonify({
            "status": "error",
            "message": "login_failed"
        }), 500


# ------------------------------
# Google OAuth 2.0 Helpers & Routes
# ------------------------------

def _calculate_age_from_dob(dob_str):
    if not dob_str or not isinstance(dob_str, str):
        return None
    try:
        born = datetime.strptime(dob_str.strip()[:10], "%Y-%m-%d").date()
        today = date.today()
        return today.year - born.year - ((today.month, today.day) < (born.month, born.day))
    except Exception:
        return None


def _serialize_user(user_doc):
    if not user_doc:
        return None
    return {
        "id": str(user_doc.get("_id")),
        "name": user_doc.get("name") or "",
        "email": user_doc.get("email") or "",
        "avatar": user_doc.get("avatar") or "",
        "provider": user_doc.get("provider") or "local",
        "dob": user_doc.get("dob") or "",
        "age": user_doc.get("age"),
        "gender": user_doc.get("gender") or "",
        "heightCm": user_doc.get("heightCm"),
        "weightKg": user_doc.get("weightKg"),
    }


_GOOGLE_EXCHANGE_CODES = {}


def _issue_exchange_code(jwt_token, user_doc):
    now = time.time()
    # Purge expired codes
    expired = [k for k, v in _GOOGLE_EXCHANGE_CODES.items() if v["exp"] < now]
    for k in expired:
        _GOOGLE_EXCHANGE_CODES.pop(k, None)
    code = secrets.token_urlsafe(32)
    _GOOGLE_EXCHANGE_CODES[code] = {
        "token": jwt_token,
        "user": _serialize_user(user_doc),
        "exp": now + 60,
    }
    return code


@auth_bp.route("/google", methods=["GET"])
def google_login():
    client_id = (os.getenv("GOOGLE_CLIENT_ID") or "").strip()
    redirect_uri = (os.getenv("GOOGLE_REDIRECT_URI") or "http://127.0.0.1:5000/auth/google/callback").strip()
    frontend_url = (os.getenv("FRONTEND_URL") or "http://localhost:3000").strip().rstrip("/")

    if not client_id or client_id.startswith("your_copied"):
        logger.warning("Google OAuth requested but GOOGLE_CLIENT_ID is not configured.")
        return redirect(f"{frontend_url}/auth?google_error=not_configured")

    state = secrets.token_urlsafe(24)
    params = urlencode({
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "access_type": "online",
        "prompt": "select_account",
        "state": state,
    })
    resp = make_response(redirect(f"https://accounts.google.com/o/oauth2/v2/auth?{params}"))
    resp.set_cookie("google_oauth_state", state, httponly=True, samesite="Lax", max_age=600)
    return resp


@auth_bp.route("/google/callback", methods=["GET"])
def google_callback():
    frontend_url = (os.getenv("FRONTEND_URL") or "http://localhost:3000").strip().rstrip("/")
    client_id = (os.getenv("GOOGLE_CLIENT_ID") or "").strip()
    client_secret = (os.getenv("GOOGLE_CLIENT_SECRET") or "").strip()
    redirect_uri = (os.getenv("GOOGLE_REDIRECT_URI") or "http://127.0.0.1:5000/auth/google/callback").strip()

    error = request.args.get("error")
    code = request.args.get("code")
    state = request.args.get("state")
    expected_state = request.cookies.get("google_oauth_state")

    if error or not code:
        logger.warning(f"Google OAuth callback error or missing code: {error}")
        return redirect(f"{frontend_url}/auth?google_error=access_denied")

    if not expected_state or not state or not secrets.compare_digest(state, expected_state):
        logger.warning("Google OAuth state missing or mismatch")
        return redirect(f"{frontend_url}/auth?google_error=invalid_state")

    try:
        token_resp = requests.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": client_id,
                "client_secret": client_secret,
                "redirect_uri": redirect_uri,
                "grant_type": "authorization_code",
            },
            timeout=15,
        )
        if token_resp.status_code != 200:
            logger.error(f"Google token exchange failed: {token_resp.status_code} {token_resp.text}")
            return redirect(f"{frontend_url}/auth?google_error=token_exchange_failed")

        access_token = token_resp.json().get("access_token")
        if not access_token:
            return redirect(f"{frontend_url}/auth?google_error=missing_access_token")

        userinfo_resp = requests.get(
            "https://www.googleapis.com/oauth2/v3/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
            timeout=15,
        )
        if userinfo_resp.status_code != 200:
            logger.error(f"Google userinfo failed: {userinfo_resp.status_code}")
            return redirect(f"{frontend_url}/auth?google_error=userinfo_failed")

        info = userinfo_resp.json()
        email = (info.get("email") or "").strip().lower()
        name = (info.get("name") or "").strip()
        avatar = (info.get("picture") or "").strip()
        google_sub = info.get("sub") or ""

        if not email:
            return redirect(f"{frontend_url}/auth?google_error=missing_email")

        col = users_collection()
        existing = col.find_one({"email": email})
        if existing:
            col.update_one(
                {"_id": existing["_id"]},
                {
                    "$set": {
                        "name": name or existing.get("name", ""),
                        "avatar": avatar or existing.get("avatar", ""),
                        "google_sub": google_sub,
                        "provider": "google",
                        "updated_at": datetime.utcnow(),
                    }
                },
            )
            user_id = str(existing["_id"])
        else:
            res = col.insert_one({
                "email": email,
                "name": name,
                "avatar": avatar,
                "google_sub": google_sub,
                "provider": "google",
                "dob": "",
                "age": None,
                "gender": "",
                "heightCm": None,
                "weightKg": None,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
            })
            user_id = str(res.inserted_id)

        jwt_token = generate_token(user_id)
        user_doc = col.find_one({"_id": ObjectId(user_id)})
        exchange_code = _issue_exchange_code(jwt_token, user_doc)
        logger.info(f"Google OAuth login successful for {email}")
        resp = make_response(redirect(f"{frontend_url}/auth?google_code={exchange_code}"))
        resp.delete_cookie("google_oauth_state")
        return resp

    except Exception:
        logger.exception("Google OAuth callback failed")
        return redirect(f"{frontend_url}/auth?google_error=server_error")


@auth_bp.route("/google/exchange", methods=["POST"])
def google_exchange():
    data = request.get_json(silent=True) or {}
    code = (data.get("code") or "").strip()
    if not code:
        return jsonify({"status": "error", "message": "Missing exchange code"}), 400

    entry = _GOOGLE_EXCHANGE_CODES.pop(code, None)
    if not entry or entry["exp"] < time.time():
        return jsonify({"status": "error", "message": "Invalid or expired exchange code"}), 401

    return jsonify({
        "status": "success",
        "token": entry["token"],
        "user": entry["user"],
    }), 200


def _get_authenticated_user():
    auth_header = request.headers.get("Authorization") or ""
    if not auth_header.startswith("Bearer "):
        return None
    token = auth_header.replace("Bearer ", "", 1).strip()
    payload = decode_token(token)
    if not payload or not isinstance(payload, dict):
        return None
    user_id = payload.get("user_id")
    if not user_id:
        return None
    try:
        return users_collection().find_one({"_id": ObjectId(user_id)})
    except Exception:
        return None


@auth_bp.route("/me", methods=["GET"])
def get_me():
    user = _get_authenticated_user()
    if not user:
        return jsonify({"status": "error", "message": "Unauthorized"}), 401
    return jsonify({"status": "success", "user": _serialize_user(user)}), 200


@auth_bp.route("/profile", methods=["PUT"])
def update_profile():
    user = _get_authenticated_user()
    if not user:
        return jsonify({"status": "error", "message": "Unauthorized"}), 401

    data = request.get_json(silent=True) or {}
    updates = {"updated_at": datetime.utcnow()}

    if "dob" in data and isinstance(data["dob"], str):
        dob_val = data["dob"].strip()[:10]
        updates["dob"] = dob_val
        calc_age = _calculate_age_from_dob(dob_val)
        if calc_age is not None and 0 < calc_age < 130:
            updates["age"] = calc_age

    if "gender" in data and isinstance(data["gender"], str):
        updates["gender"] = data["gender"].strip()

    if "heightCm" in data and data["heightCm"] is not None:
        try:
            h = float(data["heightCm"])
            if 40 <= h <= 260:
                updates["heightCm"] = round(h, 1)
        except (TypeError, ValueError):
            pass

    if "weightKg" in data and data["weightKg"] is not None:
        try:
            w = float(data["weightKg"])
            if 10 <= w <= 350:
                updates["weightKg"] = round(w, 1)
        except (TypeError, ValueError):
            pass

    users_collection().update_one({"_id": user["_id"]}, {"$set": updates})
    updated_user = users_collection().find_one({"_id": user["_id"]})
    return jsonify({"status": "success", "user": _serialize_user(updated_user)}), 200