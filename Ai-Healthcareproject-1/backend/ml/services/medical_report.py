from datetime import datetime
from utils.logger import setup_logger

logger = setup_logger()


class MedicalReportGenerator:
    """
    Generates structured medical reports from AI predictions.
    """

    def generate(self, prediction, risk, recommendations):

        try:

            report = {

                "report_generated_at": datetime.utcnow().isoformat(),

                "clinical_summary": {

                    "predicted_disease": prediction.get("disease"),

                    "confidence": prediction.get("confidence"),

                    "risk_level": risk.get("risk_level")
                },

                "risk_assessment": risk,

                "recommendations": recommendations,

                "system_metadata": {

                    "model_version": prediction.get("model_version", "unknown"),

                    "ai_system": "Healthcare Risk Prediction Engine"

                },

                "disclaimer":

                    "This AI-generated report is for informational purposes only "
                    "and does not constitute medical advice. "
                    "Consult a licensed healthcare professional."

            }

            logger.info("Medical report generated")

            return report

        except Exception as e:

            logger.error(f"Report generation failed: {e}")

            return {

                "error": "Report generation failed"

            }


report_generator = MedicalReportGenerator()