from flask import Flask, jsonify, request
import traceback

from config import Config
from utils.logger import setup_logger

logger = setup_logger()


# =========================================
# APP
# =========================================

app = Flask(__name__)


@app.after_request
def add_security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if request.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response

APP_VERSION = "AI_HEALTHCARE_V4"
ENGINE = "V4_SCORING_ENGINE"


# =========================================
# INIT DATABASE
# =========================================

def init_database():

    try:

        from database.database import init_db

        db = init_db()

        if db is None:

            logger.error("Database initialization failed")

            return

        logger.info("Database initialized")

    except Exception as e:

        logger.error(
            f"DB init failed: {e}"
        )

        traceback.print_exc()


# =========================================
# LOAD MODELS
# =========================================

def load_models():

    try:

        from ml.model_loader import preload_models

        preload_models()

        logger.info("Models loaded")

    except Exception as e:

        logger.error(
            f"Model load failed: {e}"
        )

        traceback.print_exc()


# =========================================
# LOAD METRICS
# =========================================

def load_metrics():

    try:

        from ml.services.report_service import load_metrics

        load_metrics()

        logger.info("Metrics loaded")

    except Exception as e:

        logger.warning(
            f"Metrics load failed: {e}"
        )


# =========================================
# REGISTER ROUTES
# =========================================

def register_routes():

    try:

        from api.prediction_routes import prediction_bp
        from api.chatbot_routes import chatbot_bp
        from auth.auth_routes import auth_bp
        app.register_blueprint(chatbot_bp, url_prefix="/api")
        app.register_blueprint(auth_bp)

        app.register_blueprint(
            prediction_bp,
            url_prefix="/api"
        )

        logger.info(
            "Prediction routes registered"
        )

    except Exception as e:

        logger.error(
            "Route error"
        )

        traceback.print_exc()


# =========================================
# HEALTH CHECK
# =========================================

@app.route("/health")
def health():

    return jsonify({

        "status": "ok",

        "version": APP_VERSION,

        "engine": ENGINE

    })


@app.route("/health/db")
def database_health():

    from database.database import db_status

    status = db_status()
    http_status = 200 if status.get("status") == "ok" else 503

    return jsonify(status), http_status


# =========================================
# ROOT
# =========================================

@app.route("/")
def root():

    return jsonify({

        "message": "AI Healthcare API",

        "version": APP_VERSION,

        "engine": ENGINE

    })


# =========================================
# STARTUP
# =========================================

def init_scoring_and_shap():
    try:
        import shap
        from ml.model_loader import get_model

        logger.info(f"Initializing scoring engine: {ENGINE}")
        initialized = 0
        for disease in ("diabetes", "heart", "hypertension", "kidney", "liver", "obesity"):
            model = get_model(disease)
            if model is None:
                continue
            try:
                shap.Explainer(model)
                initialized += 1
            except Exception as e:
                logger.warning(f"SHAP warm init skipped for {disease}: {e}")

        logger.info(f"SHAP initialized ({initialized} explainers ready)")
    except Exception as e:
        logger.warning(f"Scoring/SHAP warm init skipped: {e}")


def startup():

    logger.info(
        "Starting AI Healthcare V4"
    )

    init_database()

    load_models()

    init_scoring_and_shap()

    load_metrics()

    register_routes()

    logger.info(
        "Startup complete"
    )


startup()


# =========================================
# RUN
# =========================================

if __name__ == "__main__":
    if getattr(Config, "ENVIRONMENT", "development").lower() == "production":
        raise RuntimeError(
            "Do not run Flask dev server in production. Use: gunicorn -w 4 -b 0.0.0.0:5000 app:app"
        )

    app.run(

        host=getattr(Config, "HOST", "127.0.0.1"),

        port=getattr(Config, "PORT", 5000),

        debug=False

    )
