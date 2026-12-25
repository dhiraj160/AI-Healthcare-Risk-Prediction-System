from flask import Blueprint, jsonify, request, g
from functools import wraps
import time

from ml.services.monitoring_service import monitor
from auth.auth_utils import decode_token
from utils.logger import setup_logger

logger = setup_logger()

admin_bp = Blueprint(
    "admin",
    __name__,
    url_prefix="/admin"
)


# ======================================================
# Utility: Standard API Response
# ======================================================

def api_response(status="success", data=None, message=None, code=200):

    payload = {
        "status": status
    }

    if message:
        payload["message"] = message

    if data is not None:
        payload["data"] = data

    return jsonify(payload), code


# ======================================================
# Admin Authentication Middleware
# ======================================================

def admin_required(f):

    @wraps(f)
    def decorated(*args, **kwargs):

        start = time.time()

        auth_header = request.headers.get("Authorization")

        if not auth_header:

            return api_response(
                status="error",
                message="Authorization token required",
                code=401
            )

        try:

            # Expect: Bearer <token>
            token = auth_header.replace("Bearer ", "")

            user = decode_token(token)

            if not user:

                return api_response(
                    status="error",
                    message="Invalid authentication token",
                    code=401
                )

            if not user.get("is_admin", False):

                return api_response(
                    status="error",
                    message="Admin privileges required",
                    code=403
                )

            # Store user in request context
            g.admin_user = user

        except Exception as e:

            logger.warning(f"Admin auth failed: {e}")

            return api_response(
                status="error",
                message="Authentication failed",
                code=401
            )

        logger.info(
            f"[ADMIN AUTH] {request.method} {request.path} "
            f"user={g.admin_user.get('user_id')}"
        )

        return f(*args, **kwargs)

    return decorated


# ======================================================
# Health Check Endpoint
# ======================================================

@admin_bp.route("/health", methods=["GET"])
@admin_required
def system_health():

    try:

        health_status = monitor.get_system_health()

        return api_response(
            data=health_status
        )

    except Exception as e:

        logger.error(f"Health check error: {e}")

        return api_response(
            status="error",
            message="System health check failed",
            code=500
        )


# ======================================================
# System Metrics Endpoint
# ======================================================

@admin_bp.route("/metrics", methods=["GET"])
@admin_required
def system_metrics():

    try:

        metrics = monitor.get_metrics()

        logger.info("Admin metrics accessed")

        return api_response(
            data=metrics
        )

    except Exception as e:

        logger.error(f"Metrics error: {e}")

        return api_response(
            status="error",
            message="Unable to retrieve system metrics",
            code=500
        )


# ======================================================
# Model Monitoring Endpoint
# ======================================================

@admin_bp.route("/models", methods=["GET"])
@admin_required
def model_status():

    try:

        models = monitor.get_model_status()

        return api_response(
            data=models
        )

    except Exception as e:

        logger.error(f"Model status error: {e}")

        return api_response(
            status="error",
            message="Unable to retrieve model status",
            code=500
        )


# ======================================================
# Admin Profile Endpoint
# ======================================================

@admin_bp.route("/me", methods=["GET"])
@admin_required
def admin_profile():

    try:

        admin_user = g.admin_user

        profile = {
            "user_id": admin_user.get("user_id"),
            "email": admin_user.get("email"),
            "role": "admin"
        }

        return api_response(
            data=profile
        )

    except Exception as e:

        logger.error(f"Admin profile error: {e}")

        return api_response(
            status="error",
            message="Unable to retrieve admin profile",
            code=500
        )