from typing import Dict, Any
from datetime import datetime

from ml.services.medical_report import report_generator
from utils.logger import setup_logger

logger = setup_logger()


class MedicalReportService:
    """
    Advanced clinical report generation service.

    Responsibilities:
    - Generate AI-powered health reports
    - Validate prediction data
    - Format output for API responses
    - Handle failures safely
    """

    def __init__(self):
        logger.info("MedicalReportService initialized")

    # -----------------------------------------------------
    # Validation Layer
    # -----------------------------------------------------

    def _validate_inputs(
        self,
        prediction: Dict[str, Any],
        risk: Dict[str, Any],
        recommendations: Dict[str, Any]
    ) -> None:
        """
        Ensure required fields exist before report generation
        """

        if prediction is None:
            raise ValueError("Prediction data missing")

        if not isinstance(prediction, dict):
            raise ValueError("Prediction must be dictionary")

        if "disease" not in prediction:
            raise ValueError("Prediction missing disease field")

        if "confidence" not in prediction:
            raise ValueError("Prediction missing confidence score")

    # -----------------------------------------------------
    # Core Report Generation
    # -----------------------------------------------------

    def generate_report(
        self,
        prediction: Dict[str, Any],
        risk: Dict[str, Any],
        recommendations: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Generate a clinical report from AI prediction output.
        """

        start_time = datetime.utcnow()

        try:

            # Validate inputs
            self._validate_inputs(prediction, risk, recommendations)

            # Generate report using lower-level engine
            report = report_generator.generate(
                prediction,
                risk,
                recommendations
            )

            execution_time = (
                datetime.utcnow() - start_time
            ).total_seconds() * 1000

            logger.info(
                f"Medical report generated for disease: "
                f"{prediction.get('disease')} "
                f"in {execution_time:.2f} ms"
            )

            return {
                "status": "success",
                "report": report,
                "metadata": {
                    "generated_at": datetime.utcnow().isoformat(),
                    "generation_time_ms": round(execution_time, 2)
                }
            }

        except Exception as e:

            logger.error(f"Medical report generation failed: {str(e)}")

            return {
                "status": "error",
                "message": "Failed to generate medical report",
                "details": str(e)
            }


# -----------------------------------------------------
# Singleton Instance (used across backend)
# -----------------------------------------------------

medical_report_service = MedicalReportService()