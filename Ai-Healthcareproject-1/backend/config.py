import os
from pathlib import Path
from dotenv import load_dotenv
load_dotenv()


# =========================================================
# PATHS
# =========================================================

BASE_DIR = Path(__file__).resolve().parent

PROJECT_ROOT = BASE_DIR.parent

BACKEND_DIR = BASE_DIR

DATASET_DIR = PROJECT_ROOT / "dataset"

MODEL_DIR = BACKEND_DIR / "ml" / "models"

LOG_DIR = BACKEND_DIR / "logs"

METRICS_FILE = BACKEND_DIR / "metrics.json"


LOG_DIR.mkdir(
    exist_ok=True
)


# =========================================================
# LOAD ENV
# =========================================================

ENV_FILE = BACKEND_DIR / ".env"

ENV_EXAMPLE_FILE = BACKEND_DIR / ".env.example"

load_dotenv(
    ENV_FILE
)


# =========================================================
# CONFIG
# =========================================================

class Config:


    # =====================================================
    # APP
    # =====================================================

    APP_NAME="AI Healthcare Prediction Platform"

    APP_VERSION="V4_SCORING_ENGINE"

    ENVIRONMENT=os.getenv(
        "ENVIRONMENT",
        "development"
    )

    DEBUG=os.getenv(
        "DEBUG",
        "False"
    ).lower()=="true"

    HOST=os.getenv(
        "HOST",
        "0.0.0.0"
    )

    PORT=int(
        os.getenv(
            "PORT",
            "5000"
        )
    )

    SECRET_KEY=os.getenv(
        "SECRET_KEY"
    ) or os.urandom(24).hex()


    # =====================================================
    # PATHS
    # =====================================================

    BASE_DIR=BACKEND_DIR

    PROJECT_ROOT=PROJECT_ROOT

    DATASET_DIR=DATASET_DIR

    MODEL_DIR=MODEL_DIR

    LOG_DIR=LOG_DIR

    METRICS_FILE=METRICS_FILE


    # =====================================================
    # ENGINE
    # =====================================================

    SCORING_ENGINE="V4"

    ENABLE_V4_ENGINE=True

    PREDICTION_CONFIDENCE_THRESHOLD=0.65

    MAX_FEATURES_ALLOWED=300


    # =====================================================
    # MODEL CACHE
    # =====================================================

    MODEL_CACHE_ENABLED=True

    MODEL_RELOAD_INTERVAL=3600


    # =====================================================
    # MONGODB
    # =====================================================

    MONGO_URI=os.getenv(

        "MONGO_URI",

        ""

    ).strip()

    MONGO_ENV_FILE=ENV_FILE

    MONGO_ENV_EXAMPLE_FILE=ENV_EXAMPLE_FILE


    DB_NAME=os.getenv(

        "DB_NAME",

        "healthcare_ai"

    )


    MONGO_TIMEOUT_MS=int(

        os.getenv(

            "MONGO_TIMEOUT_MS",

            "10000"

        )

    )


    MONGO_CONNECT_TIMEOUT_MS=int(

        os.getenv(

            "MONGO_CONNECT_TIMEOUT_MS",

            "10000"

        )

    )


    MONGO_SOCKET_TIMEOUT_MS=int(

        os.getenv(

            "MONGO_SOCKET_TIMEOUT_MS",

            "20000"

        )

    )


    MONGO_MAX_POOL_SIZE=int(

        os.getenv(

            "MONGO_MAX_POOL_SIZE",

            "100"

        )

    )


    MONGO_MIN_POOL_SIZE=int(

        os.getenv(

            "MONGO_MIN_POOL_SIZE",

            "5"

        )

    )


    MONGO_RETRY_WRITES=os.getenv(

        "MONGO_RETRY_WRITES",

        "true"

    ).lower()=="true"


    MONGO_RETRY_ATTEMPTS=int(

        os.getenv(

            "MONGO_RETRY_ATTEMPTS",

            "3"

        )

    )


    MONGO_RETRY_DELAY_SECONDS=float(

        os.getenv(

            "MONGO_RETRY_DELAY_SECONDS",

            "2"

        )

    )


    MONGO_APP_NAME=os.getenv(

        "MONGO_APP_NAME",

        "AIHealthcareV4"

    )

    ENABLE_DB_HEALTH_CHECK=True


    # =====================================================
    # SECURITY
    # =====================================================

    JWT_SECRET=os.getenv(

        "JWT_SECRET"

    ) or os.urandom(24).hex()

    TOKEN_EXPIRATION_MINUTES=120

    ENABLE_RATE_LIMIT=True

    MAX_REQUESTS_PER_MINUTE=200


    # =====================================================
    # AI HEALTH ASSISTANT (GEMINI LLM)
    # =====================================================

    GEMINI_API_KEY=os.getenv(
        "GEMINI_API_KEY",
        ""
    ).strip()

    GEMINI_MODEL=os.getenv(
        "GEMINI_MODEL",
        "gemini-3.5-flash"
    ).strip()


    # =====================================================
    # LOGGING
    # =====================================================

    LOG_LEVEL="INFO"

    LOG_FILE=LOG_DIR/"backend.log"

    ENABLE_REQUEST_LOGGING=True

    ENABLE_PREDICTION_LOGGING=True


    # =====================================================
    # API
    # =====================================================

    API_PREFIX="/api"

    ENABLE_HEALTH_CHECK=True

    ENABLE_API_DOCS=True


    # =====================================================
    # FEATURES
    # =====================================================

    FEATURES={

        "prediction":True,

        "risk_scoring":True,

        "recommendation":True,

        "report":True,

        "analytics":True,

        "explainable_ai":True

    }


    # =====================================================
    # DATASETS
    # =====================================================

    DATASETS={

        "diabetes":
        DATASET_DIR/"diabetes.csv",

        "heart":
        DATASET_DIR/"heart.csv",

        "kidney":
        DATASET_DIR/"kidney.csv",

        "liver":
        DATASET_DIR/"liver.csv",

        "obesity":
        DATASET_DIR/"obesity.csv",

        "hypertension":
        DATASET_DIR/"hypertension.csv"

    }


    # =====================================================
    # MODELS
    # =====================================================

    MODELS={

        "diabetes":
        MODEL_DIR/"diabetes_model.pkl",

        "heart":
        MODEL_DIR/"heart_model.pkl",

        "kidney":
        MODEL_DIR/"kidney_model.pkl",

        "liver":
        MODEL_DIR/"liver_model.pkl",

        "obesity":
        MODEL_DIR/"obesity_model.pkl",

        "hypertension":
        MODEL_DIR/"hypertension_model.pkl"

    }



# =========================================================
# DEVELOPMENT
# =========================================================

class DevelopmentConfig(
    Config
):

    DEBUG=True

    LOG_LEVEL="DEBUG"



# =========================================================
# PRODUCTION
# =========================================================

class ProductionConfig(
    Config
):

    DEBUG=False

    ENABLE_API_DOCS=False



# =========================================================
# TEST
# =========================================================

class TestingConfig(
    Config
):

    DEBUG=True

    DB_NAME="healthcare_ai_test"
