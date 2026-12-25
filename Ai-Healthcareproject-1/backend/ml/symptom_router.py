from utils.logger import setup_logger

logger = setup_logger()


class SymptomRouter:
    """
    AI triage layer that selects the most
    relevant disease models based on symptoms.
    """

    def route(self, features):

        candidates = []

        try:

            glucose = features.get("glucose", 0)
            bmi = features.get("bmi", 0)
            creatinine = features.get("serum_creatinine", 0)
            bilirubin = features.get("total_bilirubin", 0)
            cholesterol = features.get("cholesterol", 0)

            # Diabetes indicators
            if glucose > 140:
                candidates.append("diabetes")

            # Obesity indicators
            if bmi > 30:
                candidates.append("obesity")

            # Kidney indicators
            if creatinine > 1.2:
                candidates.append("kidney")

            # Liver indicators
            if bilirubin > 1.5:
                candidates.append("liver")

            # Heart indicators
            if cholesterol > 240:
                candidates.append("heart")

            # Hypertension indicators
            if features.get("blood_pressure", 0) > 140:
                candidates.append("hypertension")

            if not candidates:
                candidates = [
                    "diabetes",
                    "heart",
                    "hypertension"
                ]

            logger.info(f"Router selected models: {candidates}")

            return candidates

        except Exception as e:

            logger.error(f"Symptom router failed: {e}")

            return []