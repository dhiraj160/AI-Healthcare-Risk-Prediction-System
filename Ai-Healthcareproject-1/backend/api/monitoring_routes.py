from flask import Blueprint, jsonify, request, g
from datetime import datetime
from functools import wraps

from utils.logger import setup_logger
from auth.auth_utils import decode_token

from ml.services.monitoring_service import monitor
from ml.services.cache_service import prediction_cache
from utils.rate_limiter import rate_limiter
from ml.model_registry import model_registry


logger = setup_logger()

monitoring_bp = Blueprint(
    "monitoring",
    __name__,
    url_prefix="/monitoring"
)


# -------------------------------------------------------
# Admin Authentication Middleware
# -------------------------------------------------------

def admin_required(f):

    @wraps(f)
    def decorated(*args, **kwargs):

        auth_header = request.headers.get("Authorization")

        if not auth_header:

            return jsonify({
                "status": "error",
                "message": "Admin token required"
            }), 401

        try:

            token = auth_header.replace("Bearer ", "").strip()
            user = decode_token(token)

            if not user or not isinstance(user, dict):
                return jsonify({
                    "status": "error",
                    "message": "Invalid or expired admin token"
                }), 401

            if not user.get("is_admin", False):
                return jsonify({
                    "status": "error",
                    "message": "Admin privileges required"
                }), 403

            g.user = user

        except Exception:

            return jsonify({
                "status": "error",
                "message": "Invalid admin token"
            }), 401

        return f(*args, **kwargs)

    return decorated


# -------------------------------------------------------
# System Health Check
# -------------------------------------------------------

@monitoring_bp.route("/health", methods=["GET"])
def system_health():

    return jsonify({

        "service": "AI Healthcare Monitoring Service",

        "status": "healthy",

        "timestamp": datetime.utcnow().isoformat()

    })


# -------------------------------------------------------
# Prediction Metrics
# -------------------------------------------------------

@monitoring_bp.route("/metrics", methods=["GET"])
@admin_required
def prediction_metrics():

    metrics = monitor.get_metrics()

    return jsonify({

        "status": "success",

        "metrics": metrics,

        "timestamp": datetime.utcnow().isoformat()

    })


# -------------------------------------------------------
# Model Registry Status
# -------------------------------------------------------

@monitoring_bp.route("/models", methods=["GET"])
@admin_required
def model_status():

    metadata = model_registry.get_metadata()

    return jsonify({

        "status": "success",

        "models_loaded": len(metadata),

        "models": metadata,

        "timestamp": datetime.utcnow().isoformat()

    })


# -------------------------------------------------------
# Cache Monitoring
# -------------------------------------------------------

@monitoring_bp.route("/cache", methods=["GET"])
@admin_required
def cache_status():

    cache_size = len(prediction_cache.cache)

    return jsonify({

        "status": "success",

        "cache_entries": cache_size,

        "cache_ttl_seconds": prediction_cache.ttl,

        "timestamp": datetime.utcnow().isoformat()

    })


# -------------------------------------------------------
# Rate Limiter Monitoring
# -------------------------------------------------------

@monitoring_bp.route("/rate-limiter", methods=["GET"])
@admin_required
def rate_limiter_status():

    active_users = len(rate_limiter.requests)

    return jsonify({

        "status": "success",

        "active_users_tracked": active_users,

        "max_requests": rate_limiter.max_requests,

        "window_seconds": rate_limiter.window,

        "timestamp": datetime.utcnow().isoformat()

    })


# -------------------------------------------------------
# Full System Monitoring Dashboard
# -------------------------------------------------------

@monitoring_bp.route("/dashboard", methods=["GET"])
@admin_required
def monitoring_dashboard():

    try:

        system_metrics = monitor.get_metrics()

        model_info = model_registry.get_metadata()

        cache_size = len(prediction_cache.cache)

        active_rate_users = len(rate_limiter.requests)

        dashboard = {

            "system_metrics": system_metrics,

            "model_registry": model_info,

            "cache_entries": cache_size,

            "rate_limiter_active_users": active_rate_users,

            "generated_at": datetime.utcnow().isoformat()

        }

        logger.info("Monitoring dashboard accessed")

        return jsonify({

            "status": "success",

            "dashboard": dashboard

        })

    except Exception:

        logger.exception("Monitoring dashboard failed")

        return jsonify({

            "status": "error",

            "message": "Monitoring service unavailable"

        }), 500