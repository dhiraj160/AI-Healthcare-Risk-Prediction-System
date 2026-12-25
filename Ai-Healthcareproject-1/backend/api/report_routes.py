from flask import Blueprint, request, jsonify, g
from datetime import datetime

from ml.services.report_service import generate_health_report
from ml.services.timeline_service import get_patient_timeline

from database.database import save_prediction
from utils.logger import setup_logger
from utils.validators import validate_input
from auth.auth_utils import decode_token

from functools import wraps


logger = setup_logger()

report_bp = Blueprint("report", __name__, url_prefix="/report")


# ---------------------------------------------
# Authentication Middleware
# ---------------------------------------------

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):

        auth_header = request.headers.get("Authorization")

        if not auth_header:
            return jsonify({
                "status": "error",
                "message": "Authentication token missing"
            }), 401

        try:

            token = auth_header.replace("Bearer ", "").strip()
            user = decode_token(token)

            if not user or not isinstance(user, dict):
                return jsonify({
                    "status": "error",
                    "message": "Invalid or expired token"
                }), 401

            g.user = user

        except Exception:

            return jsonify({
                "status": "error",
                "message": "Invalid or expired token"
            }), 401

        return f(*args, **kwargs)

    return decorated


# ---------------------------------------------
# Generate Health Report
# ---------------------------------------------

@report_bp.route("/generate", methods=["POST"])
@token_required
def generate_report():

    try:

        data = request.json

        valid, result = validate_input(data)

        if not valid:

            return jsonify({
                "status": "error",
                "validation_errors": result
            }), 400


        validated_data = result["validated_data"]


        report = generate_health_report(validated_data)


        record = {
            "user": g.user,
            "input": validated_data,
            "report": report,
            "timestamp": datetime.utcnow()
        }

        save_prediction(record)


        logger.info("Health report generated successfully")

        return jsonify({
            "status": "success",
            "report": report
        })


    except Exception as e:

        logger.exception("Health report generation failed")

        return jsonify({
            "status": "error",
            "message": "Report generation failed"
        }), 500


# ---------------------------------------------
# User Health Timeline
# ---------------------------------------------

@report_bp.route("/timeline", methods=["GET"])
@token_required
def get_timeline():

    try:

        timeline = get_patient_timeline(g.user.get("user_id", ""))

        return jsonify({
            "status": "success",
            "timeline": timeline
        })

    except Exception:

        logger.exception("Timeline retrieval failed")

        return jsonify({
            "status": "error",
            "message": "Unable to fetch timeline"
        }), 500


# ---------------------------------------------
# System Report Status
# ---------------------------------------------

@report_bp.route("/status", methods=["GET"])
def report_status():

    return jsonify({
        "service": "AI Healthcare Report Engine",
        "status": "running",
        "timestamp": datetime.utcnow().isoformat()
    })