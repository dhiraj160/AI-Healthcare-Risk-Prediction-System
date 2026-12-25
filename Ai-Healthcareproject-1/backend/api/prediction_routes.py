from flask import Blueprint, request, jsonify
import time
import uuid
import traceback

from config import Config
from ml.predictor import predict_disease
from ml.services.report_service import generate_health_report
from utils.logger import setup_logger
from utils.rate_limiter import rate_limiter

logger = setup_logger()

# =========================================
# BLUEPRINT
# =========================================

prediction_bp = Blueprint(
    "prediction",
    __name__
)

API_VERSION = "V4_SCORING_ENGINE"


# =========================================
# SAFE JSON
# =========================================

def safe_json():

    try:

        data = request.get_json(
            force=True,
            silent=True
        )

        if data is None:
            return {}

        if not isinstance(data, dict):
            return {}

        return data

    except Exception:

        return {}


# =========================================
# VALIDATION
# =========================================

def validate_input(data):

    if not data:
        return False, "empty_request"

    if "symptoms" not in data:
        return False, "symptoms_missing"

    if not isinstance(
        data["symptoms"],
        dict
    ):
        return False, "invalid_symptoms"

    if len(data["symptoms"]) > 50:
        return False, "too_many_symptoms"

    for k, v in data["symptoms"].items():
        if not isinstance(k, str) or not k.strip() or len(k) > 64:
            return False, "invalid_symptom_key"
        if not isinstance(v, (int, float, bool)) or (isinstance(v, (int, float)) and (v < 0 or v > 3650)):
            return False, "invalid_symptom_value"

    lifestyle = data.get("lifestyle", {})
    if not isinstance(lifestyle, dict) or len(lifestyle) > 20:
        return False, "invalid_lifestyle"

    user_id = data.get("user_id", "guest")
    if not isinstance(user_id, str) or len(user_id) > 64:
        return False, "invalid_user_id"

    age = data.get(
        "age",
        40
    )

    try:

        age = int(age)

        if age < 1 or age > 120:

            return False, "invalid_age"

    except:

        return False, "invalid_age"

    return True, None


# =========================================
# NORMALIZE
# =========================================

def normalize(data):

    return {

        "user_id":
        str(
            data.get(
                "user_id",
                "guest"
            )
        ),

        "age":
        int(
            data.get(
                "age",
                40
            )
        ),

        "symptoms":
        data.get(
            "symptoms",
            {}
        ),

        "lifestyle":
        data.get(
            "lifestyle",
            {}
        )
    }


# =========================================
# /api/predict
# =========================================

@prediction_bp.route(
    "/predict",
    methods=["POST"]
)
def predict():

    request_id = str(
        uuid.uuid4()
    )

    start = time.time()

    try:

        logger.info(
            f"[START] {request_id}"
        )

        raw = safe_json()

        client_ip = request.remote_addr or "unknown"
        if not rate_limiter.is_allowed(f"predict:ip:{client_ip}"):
            return jsonify({
                "status": "error",
                "message": "rate_limit_exceeded",
                "request_id": request_id
            }), 429

        valid,error = validate_input(
            raw
        )

        if not valid:

            return jsonify({

                "status":"error",

                "message":error,

                "request_id":
                request_id

            }),400

        data = normalize(raw)

        user_id = data["user_id"]

        logger.info(
            f"[INPUT] user={user_id}"
        )

        # =================================
        # RUN AI ENGINE
        # =================================

        result = predict_disease({

            "age":
            data["age"],

            "symptoms":
            data["symptoms"],

            "lifestyle":
            data["lifestyle"]

        })

        if result is None:

            raise Exception(
                "Predictor returned None"
            )

        prediction = result.get(
            "prediction",
            {}
        )

        disease = prediction.get(
            "disease",
            "unknown"
        )

        confidence = float(

            prediction.get(

                "confidence",

                0

            )

        )

        risk_level = prediction.get(

            "risk_level",

            "low"

        )

        matched = prediction.get(

            "matched_symptoms",

            []

        )

        explanation = prediction.get(

            "explanation",

            {}

        )

        # =================================
        # REPORT
        # =================================

        report = generate_health_report(

            user_id=user_id,

            disease=disease,

            risk=confidence,

            explanation=explanation,

            lifestyle=data["lifestyle"],

            symptoms=data["symptoms"]

        )

        elapsed = round(

            (time.time()-start)*1000,

            2

        )

        logger.info(

            f"[RESULT]"

            f" id={request_id}"

            f" disease={disease}"

            f" confidence={confidence}"

        )

        return jsonify({

            "status":"success",

            "request_id":
            request_id,

            "api_version":
            API_VERSION,

            "prediction":{

                "disease":
                disease,

                "confidence":
                round(
                    confidence,
                    4
                ),

                "risk_level":
                risk_level,

                "matched_symptoms":
                matched,

                "explanation":
                explanation

            },

            "meta":{

                "time_ms":
                elapsed

            },

            "report":
            report

        })


    except Exception as e:

        logger.error(

            f"[ERROR]"

            f" id={request_id}"

            f" {str(e)}"

        )

        traceback.print_exc()

        return jsonify({

            "status":"error",

            "request_id":
            request_id,

            "message":
            "prediction_failed"

        }),500


# =========================================
# TEST
# =========================================

@prediction_bp.route(
    "/test",
    methods=["GET"]
)
def test():
    if getattr(Config, "ENVIRONMENT", "development").lower() == "production":
        return jsonify({"status": "error", "message": "not_found"}), 404

    return jsonify({

        "status":"ok",

        "request_id":
        str(uuid.uuid4()),

        "engine":
        API_VERSION,

        "message":
        "Prediction API running"

    })


# =========================================
# HEALTH
# =========================================

@prediction_bp.route(
    "/health",
    methods=["GET"]
)
def health():

    return jsonify({

        "status":"healthy",

        "request_id":
        str(uuid.uuid4()),

        "engine":
        API_VERSION

    })