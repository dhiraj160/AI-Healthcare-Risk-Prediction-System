import json
import os
import uuid
from datetime import datetime

from utils.logger import setup_logger
from database.database import get_db


logger = setup_logger()


# =========================================================
# PATH RESOLVE
# =========================================================

def get_backend_root():

    current = os.path.abspath(__file__)

    # backend/ml/services/report_service.py
    # -> backend

    return os.path.dirname(
        os.path.dirname(
            os.path.dirname(current)
        )
    )


BACKEND_DIR = get_backend_root()

METRICS_PATH = os.path.join(
    BACKEND_DIR,
    "metrics.json"
)


# =========================================================
# METRICS LOADER
# =========================================================

def load_metrics():

    if not os.path.exists(METRICS_PATH):

        logger.warning(
            f"metrics.json not found -> {METRICS_PATH}"
        )

        return {}

    try:

        with open(METRICS_PATH, "r") as f:

            data = json.load(f)

            if not isinstance(data, dict):
                return {}

            logger.info("metrics.json loaded")

            return data

    except Exception as e:

        logger.error(f"metrics load error: {e}")

        return {}


# =========================================================
# JSON SAFE
# =========================================================

def json_safe(obj):

    if isinstance(obj, dict):

        out = {}

        for k, v in obj.items():

            if k == "_id":
                out[k] = str(v)
            else:
                out[k] = json_safe(v)

        return out

    if isinstance(obj, list):

        return [json_safe(x) for x in obj]

    return obj


# =========================================================
# REPORT SERVICE V5 (V4 ENGINE ONLY)
# =========================================================

class HealthReportService:

    def __init__(self):

        self.metrics = load_metrics()

        self.collection = None

        self.connect_db()


    # --------------------------------------------------
    # DB
    # --------------------------------------------------

    def connect_db(self):

        try:

            db = get_db()

            self.collection = db["predictions"]

            logger.info("Report DB connected")

        except Exception as e:

            logger.warning(f"DB not ready: {e}")

            self.collection = None


    # --------------------------------------------------
    # RISK LEVEL (V4 ENGINE)
    # --------------------------------------------------

    def risk_level(self, risk):

        r = float(risk)

        if r >= 0.8:
            return "high"

        if r >= 0.5:
            return "medium"

        return "low"


    # --------------------------------------------------
    # SEVERITY
    # --------------------------------------------------

    def severity(self, risk):

        r = float(risk)

        if r >= 0.9:
            return "critical"

        if r >= 0.75:
            return "high"

        if r >= 0.5:
            return "moderate"

        return "low"


    # --------------------------------------------------
    # METRICS
    # --------------------------------------------------

    def get_metrics(self, disease):

        if not disease:
            return {}

        return self.metrics.get(
            disease,
            {}
        )


    # --------------------------------------------------
    # BUILD REPORT
    # --------------------------------------------------

    def build(

        self,
        user_id,
        disease,
        risk,
        explanation=None,
        lifestyle=None,
        recommendations=None,
        symptoms=None

    ):

        level = self.risk_level(risk)

        sev = self.severity(risk)

        metrics = self.get_metrics(disease)

        report = {

            "report_id": str(uuid.uuid4()),

            "user_id": user_id,

            "prediction": {

                "engine": "V4_SCORING_ENGINE",

                "disease": disease,

                "confidence": float(risk),

                "risk_level": level,

                "severity": sev

            },

            "model_metrics": metrics,

            "symptoms": symptoms or {},

            "lifestyle": lifestyle or {},

            "explanation": explanation or {},

            "recommendations": recommendations or [],

            "system": {

                "engine_version": "V4",

                "timestamp": datetime.utcnow().isoformat(),

                "metrics_file": METRICS_PATH

            }

        }

        return report


    # --------------------------------------------------
    # SAVE
    # --------------------------------------------------

    def save(self, report):

        if self.collection is None:
            return None

        try:

            r = self.collection.insert_one(report)

            return str(r.inserted_id)

        except Exception as e:

            logger.error(f"save failed: {e}")

            return None


    # --------------------------------------------------
    # GENERATE
    # --------------------------------------------------

    def generate(

        self,
        user_id,
        disease,
        risk,
        explanation=None,
        lifestyle=None,
        recommendations=None,
        symptoms=None

    ):

        report = self.build(

            user_id,
            disease,
            risk,
            explanation,
            lifestyle,
            recommendations,
            symptoms

        )

        record_id = self.save(report)

        report["record_id"] = record_id

        return json_safe(report)


# =========================================================
# SINGLETON
# =========================================================

_service = HealthReportService()


# =========================================================
# PUBLIC API
# =========================================================

def generate_health_report(

    user_id,
    disease,
    risk,
    explanation=None,
    lifestyle=None,
    recommendations=None,
    symptoms=None

):

    return _service.generate(

        user_id,
        disease,
        risk,
        explanation,
        lifestyle,
        recommendations,
        symptoms

    )