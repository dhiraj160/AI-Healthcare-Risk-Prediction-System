from datetime import datetime
from utils.logger import setup_logger


logger = setup_logger()


class DoctorReferralEngine:
    """
    AI doctor referral engine.

    Maps predicted diseases to appropriate medical specialists
    and provides consultation guidance.
    """

    def __init__(self):

        self.specialist_mapping = {

            "diabetes": {
                "specialist": "Endocrinologist",
                "department": "Endocrinology",
                "urgency": "Medium"
            },

            "heart": {
                "specialist": "Cardiologist",
                "department": "Cardiology",
                "urgency": "High"
            },

            "hypertension": {
                "specialist": "Cardiologist",
                "department": "Cardiology",
                "urgency": "Medium"
            },

            "obesity": {
                "specialist": "Nutritionist",
                "department": "Diet & Nutrition",
                "urgency": "Low"
            },

            "kidney": {
                "specialist": "Nephrologist",
                "department": "Nephrology",
                "urgency": "High"
            },

            "liver": {
                "specialist": "Hepatologist",
                "department": "Hepatology",
                "urgency": "Medium"
            }
        }


    # ------------------------------------------------
    # Main referral function
    # ------------------------------------------------

    def recommend(self, disease):

        disease = disease.lower()

        specialist_info = self.specialist_mapping.get(

            disease,

            {
                "specialist": "General Physician",
                "department": "General Medicine",
                "urgency": "Low"
            }

        )

        result = {

            "recommended_specialist": specialist_info["specialist"],

            "department": specialist_info["department"],

            "urgency_level": specialist_info["urgency"],

            "consultation_advice":

                f"Consult a {specialist_info['specialist']} "
                f"from the {specialist_info['department']} department.",

            "referral_generated_at": datetime.utcnow().isoformat()

        }

        logger.info(
            f"Doctor referral generated for disease: {disease}"
        )

        return result


# ------------------------------------------------
# Singleton referral engine
# ------------------------------------------------

doctor_referral = DoctorReferralEngine()