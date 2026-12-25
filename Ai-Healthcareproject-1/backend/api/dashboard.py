from flask import Blueprint, jsonify, request, g
from functools import wraps
from datetime import datetime
import uuid

from utils.logger import setup_logger
from auth.auth_utils import decode_token

from ml.services.health_analytics_service import analytics
from ml.services.monitoring_service import monitor
from ml.model_registry import model_registry


logger = setup_logger()

dashboard_bp = Blueprint(
    "dashboard",
    __name__,
    url_prefix="/dashboard"
)


# =====================================================
# Standard API Response
# =====================================================

def api_response(status="success", data=None, message=None, code=200):

    payload = {
        "status": status,
        "timestamp": datetime.utcnow().isoformat()
    }

    if message:
        payload["message"] = message

    if data is not None:
        payload["data"] = data

    return jsonify(payload), code


# =====================================================
# Admin Authentication Middleware
# =====================================================

def admin_required(f):

    @wraps(f)
    def decorated(*args, **kwargs):

        auth_header = request.headers.get("Authorization")

        if not auth_header:
            return api_response(
                status="error",
                message="Authorization token required",
                code=401
            )

        try:

            token = auth_header.replace("Bearer ", "")

            user = decode_token(token)

            if not user.get("is_admin", False):
                return api_response(
                    status="error",
                    message="Admin privileges required",
                    code=403
                )

            g.admin_user = user

        except Exception as e:

            logger.warning(f"Dashboard auth failed: {e}")

            return api_response(
                status="error",
                message="Invalid or expired token",
                code=401
            )

        return f(*args, **kwargs)

    return decorated


# =====================================================
# Dashboard Summary
# =====================================================

@dashboard_bp.route("/summary", methods=["GET"])
@admin_required
def dashboard_summary():

    request_id = str(uuid.uuid4())

    try:

        prediction_metrics = monitor.get_metrics()

        disease_distribution = analytics.dashboard()

        model_info = model_registry.get_metadata()

        summary = {

            "request_id": request_id,

            "system_metrics": prediction_metrics,

            "disease_distribution": disease_distribution,

            "models_loaded": len(model_info),

            "models": model_info

        }

        logger.info(
            f"[DASHBOARD SUMMARY] accessed by admin "
            f"{g.admin_user.get('user_id')}"
        )

        return api_response(
            data=summary
        )

    except Exception as e:

        logger.exception(
            f"Dashboard summary failed: {e}"
        )

        return api_response(
            status="error",
            message="Unable to load dashboard",
            code=500
        )


# =====================================================
# Disease Analytics
# =====================================================

@dashboard_bp.route("/diseases", methods=["GET"])
@admin_required
def disease_analytics():

    try:

        # Optional filtering
        start_date = request.args.get("start_date")
        end_date = request.args.get("end_date")

        data = analytics.dashboard(
            start_date=start_date,
            end_date=end_date
        )

        logger.info("Disease analytics requested")

        return api_response(
            data={
                "analytics": data,
                "filters": {
                    "start_date": start_date,
                    "end_date": end_date
                }
            }
        )

    except Exception as e:

        logger.exception(
            f"Disease analytics failed: {e}"
        )

        return api_response(
            status="error",
            message="Analytics unavailable",
            code=500
        )


# =====================================================
# Model Insights
# =====================================================

@dashboard_bp.route("/models", methods=["GET"])
@admin_required
def model_insights():

    try:

        models = model_registry.get_metadata()

        logger.info(
            f"Model registry accessed by {g.admin_user.get('user_id')}"
        )

        return api_response(
            data={
                "total_models": len(models),
                "models": models
            }
        )

    except Exception as e:

        logger.exception(
            f"Model insights failed: {e}"
        )

        return api_response(
            status="error",
            message="Model registry unavailable",
            code=500
        )


# =====================================================
# System Monitoring Metrics
# =====================================================

@dashboard_bp.route("/metrics", methods=["GET"])
@admin_required
def system_metrics():

    try:

        metrics = monitor.get_metrics()

        return api_response(
            data=metrics
        )

    except Exception as e:

        logger.exception(
            f"Metrics retrieval failed: {e}"
        )

        return api_response(
            status="error",
            message="Unable to retrieve system metrics",
            code=500
        )


# =====================================================
# Dashboard Health Check
# =====================================================

@dashboard_bp.route("/health", methods=["GET"])
def system_health():

    return jsonify({

        "service": "AI Healthcare Dashboard",

        "status": "running",

        "timestamp": datetime.utcnow().isoformat()

    })