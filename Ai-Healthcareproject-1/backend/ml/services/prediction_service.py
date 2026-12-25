import uuid
import time
from datetime import datetime

from ml.predictor import predict_disease

from ml.services.recommendation_service import generate_recommendations
from ml.services.report_service import generate_health_report

from database.database import save_prediction

from utils.logger import setup_logger


logger = setup_logger()


# =========================================================
# PREDICTION SERVICE V4
# =========================================================

class PredictionService:

    def __init__(self):
        pass

    # -------------------------------------------------
    # REQUEST ID
    # -------------------------------------------------

    def generate_request_id(self):

        return str(uuid.uuid4())

    # -------------------------------------------------
    # SAVE
    # -------------------------------------------------

    def persist_prediction(
        self,
        user_id,
        disease,
        confidence,
        results,
    ):

        try:

            record_id = save_prediction(

                user_id=user_id,
                disease=disease,
                confidence=confidence,
                features=results

            )

            return record_id

        except Exception as e:

            logger.error(
                f"DB save failed: {e}"
            )

            return None

    # -------------------------------------------------
    # MAIN
    # -------------------------------------------------

    def run_prediction(
        self,
        user_id,
        input_data
    ):

        request_id = self.generate_request_id()

        start_time = time.time()

        try:

            logger.info(
                f"Prediction start: {request_id}"
            )

            # ===============================
            # PREDICT
            # ===============================

            pred = predict_disease(
                input_data
            )

            if not pred:

                raise Exception(
                    "Predict returned empty"
                )

            results = pred["results"]

            top = pred["top"]

            disease = top["disease"]

            risk = top["risk"]

            # ===============================
            # RECOMMENDATIONS
            # ===============================

            rec = generate_recommendations(
                disease,
                risk
            )

            # ===============================
            # REPORT
            # ===============================

            report = generate_health_report(

                user_id=user_id,

                disease=disease,

                risk=risk,

                explanation={
                    "engine":
                        top.get(
                            "engine"
                        )
                },

                lifestyle=input_data.get(
                    "lifestyle",
                    {}
                ),

                recommendations=rec.get(
                    "recommendations",
                    []
                ),

                symptoms=input_data.get(
                    "symptoms",
                    {}
                ),

            )

            # ===============================
            # SAVE
            # ===============================

            record_id = self.persist_prediction(

                user_id,
                disease,
                risk,
                results

            )

            # ===============================
            # TIME
            # ===============================

            latency = round(
                (time.time() - start_time)
                * 1000,
                2
            )

            # ===============================
            # RESPONSE
            # ===============================

            response = {

                "request_id": request_id,

                "status": "success",

                "prediction": {

                    "disease": disease,

                    "confidence": risk,

                    "risk_level":
                        rec.get(
                            "risk_level"
                        )

                },

                "top_predictions": results,

                "recommendations": rec,

                "report": report,

                "metadata": {

                    "latency_ms": latency,

                    "engine":
                        top.get(
                            "engine"
                        )

                },

                "record_id": record_id

            }

            logger.info(
                f"Prediction done {request_id}"
            )

            return response

        except Exception as e:

            logger.error(
                f"Prediction error: {e}"
            )

            return {

                "request_id": request_id,

                "status": "error",

                "message": "prediction_failed",

                "details": str(e)

            }


# =========================================================
# SINGLETON
# =========================================================

_service = PredictionService()


# =========================================================
# PUBLIC
# =========================================================

def execute_prediction(
    user_id,
    data
):

    return _service.run_prediction(
        user_id,
        data
    )