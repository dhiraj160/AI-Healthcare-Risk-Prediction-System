import numpy as np

from utils.logger import setup_logger
from ml.symptom_mapper import map_symptoms

logger = setup_logger()


# ==========================================================
# FEATURE PROCESSOR V6 FINAL FIXED
# ==========================================================

class FeatureProcessor:

    def __init__(self):

        # ================================
        # TRAIN SCHEMA (REAL DATASET)
        # ================================

        self.schemas = {

            "diabetes": [
                "HighBP","HighChol","BMI","Smoker",
                "PhysActivity","Fruits","Veggies",
                "GenHlth","MentHlth","PhysHlth",
                "Sex","Age"
            ],

            "heart": [
                "age","sex","cp","trestbps","chol",
                "fbs","restecg","thalach","exang",
                "oldpeak","slope","ca","thal"
            ],

            "kidney": [
                "age",
                "blood_pressure",
                "sugar",
                "albumin",
                "blood_urea",
                "serum_creatinine",
                "hemoglobin",
                "red_blood_cells",
                "pus_cell",
                "bacteria"
            ],

            "liver": [
                "age",
                "gender",
                "total_bilirubin",
                "direct_bilirubin",
                "alkaline_phosphotase",
                "alt",
                "ast",
                "total_proteins",
                "albumin",
                "ag_ratio"
            ],

            "obesity": [
                "age",
                "gender",
                "height",
                "weight",
                "fcvc",
                "ncp",
                "ch2o",
                "faf",
                "tue",
                "calc"
            ],

            "hypertension": [
                "age",
                "gender",
                "salt_intake",
                "stress_score",
                "bmi",
                "sleep_duration",
                "family_history",
                "smoking_status",
                "exercise_level",
                "bp_history",
                "medication"
            ],

        }

        # ================================
        # DEFAULT VALUES
        # ================================

        self.defaults = {

            "age": 40,
            "Age": 40,
            "gender": 1,
            "Sex": 1,
            "BMI": 25,
            "height": 170,
            "weight": 70,
            "blood_pressure": 120,
            "chol": 200,
        }

    # =====================================
    # SAFE NUMBER
    # =====================================

    def to_number(self, v):

        try:
            return float(v)
        except:
            return 0

    # =====================================
    # SYMPTOM → FEATURE
    # =====================================

    def symptom_to_features(
        self,
        symptoms,
        lifestyle,
        age,
        disease
    ):

        features = {}

        symptoms = map_symptoms(symptoms)

        # age
        features["age"] = age
        features["Age"] = age

        # lifestyle

        if lifestyle.get("smoking"):
            features["Smoker"] = 1
            features["smoking"] = 1

        if lifestyle.get("exercise") is False:
            features["PhysActivity"] = 0
            features["exercise"] = 0

        if lifestyle.get("alcohol"):
            features["salt_intake"] = 12

        # =================
        # diabetes
        # =================

        if disease == "diabetes":

            if symptoms.get("frequent_urination_days", 0) > 0:
                features["HighBP"] = 1

            if symptoms.get("excessive_thirst_days", 0) > 0:
                features["HighChol"] = 1

            if symptoms.get("fatigue_days", 0) > 5:
                features["GenHlth"] = 4

        # =================
        # heart
        # =================

        if disease == "heart":

            if symptoms.get("chest_pain_days", 0) > 0:
                features["cp"] = 2

            if symptoms.get("shortness_of_breath_days", 0) > 0:
                features["chol"] = 230

        # =================
        # kidney
        # =================

        if disease == "kidney":

            if symptoms.get("swelling_legs_days", 0) > 0:
                features["blood_pressure"] = 140

            if symptoms.get("urination_change_days", 0) > 0:
                features["albumin"] = 1

        # =================
        # liver
        # =================

        if disease == "liver":

            if symptoms.get("jaundice_days", 0) > 0:
                features["total_bilirubin"] = 3

        # =================
        # obesity
        # =================

        if disease == "obesity":

            if symptoms.get("snoring_days", 0) > 0:
                features["weight"] = 95
                features["height"] = 165

        # =================
        # hypertension
        # =================

        if disease == "hypertension":

            if symptoms.get("headache_days", 0) > 0:
                features["blood_pressure"] = 150

        return features

    # =====================================
    # DEFAULT FILL
    # =====================================

    def fill_defaults(self, data):

        for k, v in self.defaults.items():

            if k not in data:
                data[k] = v

        return data

    # =====================================
    # BUILD VECTOR (FIXED)
    # =====================================

    def build_vector(
        self,
        data,
        disease
    ):

        import pandas as pd

        schema = self.schemas.get(disease)

        if not schema:
            return pd.DataFrame([[0]])

        row = {}

        for col in schema:

            if col in data:
                row[col] = self.to_number(data[col])
            else:
                row[col] = 0

        df = pd.DataFrame([row])

        df = df[schema]

        return df

    # =====================================
    # PROCESS
    # =====================================

    def process(
        self,
        input_data,
        disease
    ):

        try:

            symptoms = input_data.get("symptoms", {})
            lifestyle = input_data.get("lifestyle", {})
            age = input_data.get("age", 40)

            data = {}

            data.update(

                self.symptom_to_features(
                    symptoms,
                    lifestyle,
                    age,
                    disease
                )

            )

            data = self.fill_defaults(data)

            vector = self.build_vector(
                data,
                disease
            )

            return {

                "features": data,
                "vector": vector

            }

        except Exception as e:

            logger.error(
                f"Feature error: {e}"
            )

            raise


# =======================================
# SINGLETON
# =======================================

_processor = FeatureProcessor()


def process_features(
    data,
    disease
):

    return _processor.process(
        data,
        disease
    )