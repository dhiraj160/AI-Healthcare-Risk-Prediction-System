from utils.logger import setup_logger


logger = setup_logger()


# =========================================
# SERVICE CLASS
# =========================================

class RecommendationService:

    def __init__(self):

        # ----------------------------
        # RULES
        # ----------------------------

        self.rules = {

            "diabetes": [
                "Reduce sugar intake",
                "Exercise daily",
                "Avoid processed food",
                "Check blood sugar regularly",
                "Maintain healthy weight"
            ],

            "heart": [
                "Reduce salt intake",
                "Avoid smoking",
                "Control cholesterol",
                "Daily walking recommended",
                "Manage stress"
            ],

            "hypertension": [
                "Limit salt",
                "Reduce stress",
                "Regular exercise",
                "Avoid alcohol",
                "Check blood pressure regularly"
            ],

            "kidney": [
                "Drink enough water",
                "Avoid excess protein",
                "Limit salt",
                "Monitor urine changes",
                "Avoid painkillers without doctor"
            ],

            "liver": [
                "Avoid alcohol",
                "Eat healthy food",
                "Avoid oily food",
                "Maintain weight",
                "Check liver tests"
            ],

            "obesity": [
                "Reduce calories",
                "Increase exercise",
                "Avoid junk food",
                "Sleep properly",
                "Track weight"
            ]

        }

        # fallback rules

        self.default_rules = [
            "Maintain healthy diet",
            "Exercise regularly",
            "Sleep properly",
            "Avoid smoking",
            "Regular health checkup"
        ]


    # =====================================
    # RISK LEVEL
    # =====================================

    def risk_level(self, risk):

        try:

            r = float(risk)

        except:
            r = 0

        if r >= 0.8:
            return "high"

        if r >= 0.5:
            return "medium"

        return "low"


    # =====================================
    # GET RULES
    # =====================================

    def get_rules(self, disease):

        if not disease:
            return self.default_rules

        disease = disease.lower()

        return self.rules.get(
            disease,
            self.default_rules
        )


    # =====================================
    # BUILD RESPONSE
    # =====================================

    def build(self, disease, risk):

        try:

            level = self.risk_level(risk)

            base_rules = self.get_rules(
                disease
            )

            result = {

                "disease": disease,

                "risk": round(
                    float(risk),
                    3
                ),

                "risk_level": level,

                "recommendations":
                    base_rules

            }

            # -------------------------
            # WARNINGS
            # -------------------------

            if level == "high":

                result["warning"] = (
                    "Consult doctor immediately"
                )

                result["priority"] = 3

            elif level == "medium":

                result["warning"] = (
                    "Medical check recommended"
                )

                result["priority"] = 2

            else:

                result["warning"] = (
                    "Maintain healthy lifestyle"
                )

                result["priority"] = 1

            logger.info(
                f"Recommendation -> {disease} ({level})"
            )

            return result

        except Exception as e:

            logger.error(
                f"Recommendation error: {e}"
            )

            return {

                "risk_level": "low",

                "recommendations":
                    self.default_rules,

                "warning":
                    "Maintain healthy lifestyle",

                "priority": 1
            }


# =========================================
# SINGLETON
# =========================================

_service = RecommendationService()


# =========================================
# PUBLIC FUNCTION
# =========================================

def generate_recommendations(
    disease,
    risk
):

    return _service.build(
        disease,
        risk
    )