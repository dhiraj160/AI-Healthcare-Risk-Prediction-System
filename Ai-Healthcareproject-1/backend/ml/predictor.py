import time
import uuid
import numpy as np
import shap

from ml.model_loader import get_model
from ml.feature_processor import process_features
from ml.symptom_mapper import calculate_disease_risk

from utils.logger import setup_logger

logger = setup_logger()

ENGINE = "V4_SCORING_ENGINE"


# =========================================
# MODEL CONFIDENCE (ADVANCED XGBOOST SAFE)
# =========================================

def get_model_probability(disease, input_data):

    model = get_model(disease)

    if model is None:

        logger.warning(
            f"{disease} model not found"
        )

        return None

    try:

        processed = process_features(
            input_data,
            disease
        )

        X = processed["vector"]

        # probability prediction
        if hasattr(model, "predict_proba"):

            probs = model.predict_proba(X)

            # multiclass model (obesity)
            if len(probs[0]) > 2:

                prob = np.max(
                    probs[0]
                )

            # binary model
            else:

                prob = probs[0][1]

            logger.info(
                f"{disease} probability: {prob:.4f}"
            )

            return float(prob)

        # fallback
        pred = model.predict(X)[0]

        logger.info(
            f"{disease} prediction fallback"
        )

        return float(pred)

    except Exception as e:

        logger.warning(
            f"{disease} model error: {str(e)}"
        )

        return None

# =========================================
# SHAP EXPLANATION (ONLY TOP DISEASE)
# =========================================

def get_shap_explanation(disease, input_data):

    try:

        model = get_model(disease)

        if model is None:
            return {}

        processed = process_features(input_data, disease)

        X = processed["vector"]

        explainer = shap.Explainer(model)

        shap_values = explainer(X)

        values = shap_values.values

        # Handle shape
        if len(values.shape) == 3:
            values = values[0][0]
        elif len(values.shape) == 2:
            values = values[0]

        explanation = {}

        feature_names = list(X.columns)

        max_len = min(len(feature_names), len(values))

        for i in range(max_len):

            feature = feature_names[i]

            explanation[feature] = float(values[i])

        logger.info(f"SHAP initialized for {disease}")

        return explanation

    except Exception as e:

        logger.warning(f"SHAP error: {e}")

        return {}

# =========================================
# RISK LEVEL
# =========================================

def risk_level(score):

    if score >= 0.85:
        return "high"

    if score >= 0.55:
        return "medium"

    return "low"


# =========================================
# RULE + MODEL FUSION
# =========================================

def fuse(rule_risk, model_prob):

    if model_prob is None:
        return rule_risk

    if rule_risk >= 0.85:
        final = rule_risk * 0.95 + model_prob * 0.05

    elif rule_risk >= 0.55:
        final = rule_risk * 0.85 + model_prob * 0.15

    else:
        final = rule_risk * 0.75 + model_prob * 0.25

    return max(0, min(1, final))


# =========================================
# FORCE DISEASE DETECTION
# =========================================

def detect_forced_disease(symptoms):

    if not symptoms:
        return None

    # Diabetes
    if symptoms.get("frequent_urination_days", 0) > 0 or \
       symptoms.get("excessive_thirst_days", 0) > 0:
        return "diabetes"

    # Heart
    if symptoms.get("chest_pain_days", 0) > 0 or \
       symptoms.get("arm_pain_days", 0) > 0:
        return "heart"

    # Kidney
    if symptoms.get("urination_change_days", 0) > 0 or \
       symptoms.get("swelling_legs_days", 0) > 0:
        return "kidney"

    # Liver
    if symptoms.get("jaundice_days", 0) > 0 or \
       symptoms.get("dark_urine_days", 0) > 0:
        return "liver"

    # Obesity
    obesity_score = (
        symptoms.get("snoring_days", 0)
        + symptoms.get("overeating_days", 0)
        + symptoms.get("sleep_problem_days", 0)
    )

    if obesity_score >= 2:
        return "obesity"

    # Hypertension
    if symptoms.get("headache_days", 0) > 0 or \
       symptoms.get("visual_changes_days", 0) > 0:
        return "hypertension"

    return None


# =========================================
# MAIN PREDICTION
# =========================================

def predict_disease(input_data):

    request_id = str(uuid.uuid4())

    start = time.time()

    try:

        symptoms = input_data.get("symptoms", {})
        lifestyle = input_data.get("lifestyle", {})
        age = input_data.get("age", 40)

        logger.info(f"[START] Prediction {request_id}")

        # ---------------------------------
        # RULE ENGINE
        # ---------------------------------

        rule_results = calculate_disease_risk({

            "symptoms": symptoms,
            "lifestyle": lifestyle,
            "age": age

        })

        if not rule_results:

            return {"prediction": None}

        formatted = []

        # ---------------------------------
        # SCORE CALCULATION
        # ---------------------------------

        for disease, info in rule_results:

            rule_risk = float(info.get("risk", 0))

            model_prob = get_model_probability(
                disease,
                input_data
            )

            final_risk = fuse(rule_risk, model_prob)

            formatted.append({

                "disease": disease,
                "risk": round(final_risk, 3),
                "risk_level": risk_level(final_risk),
                "matched_symptoms": info.get("matched_symptoms", [])

            })

        # ---------------------------------
        # FORCE DISEASE FILTER
        # ---------------------------------

        forced = detect_forced_disease(symptoms)

        if forced:

            filtered = [

                x for x in formatted

                if x["disease"] == forced

            ]

            if filtered:
                formatted = filtered

        # ---------------------------------
        # FINAL SORT
        # ---------------------------------

        formatted.sort(

            key=lambda x: x["risk"],

            reverse=True

        )

        top = formatted[0]

        # ---------------------------------
        # SHAP ONLY FOR TOP DISEASE
        # ---------------------------------

        shap_explanation = get_shap_explanation(

            top["disease"],

            input_data

        )

        inference = (time.time() - start) * 1000

        logger.info(

            f"[RESULT] {top['disease']} {top['risk']} {top['risk_level']}"

        )

        return {

            "engine": ENGINE,

            "request_id": request_id,

            "prediction": {

                "disease": top["disease"],
                "confidence": top["risk"],
                "risk_level": top["risk_level"],
                "matched_symptoms": top["matched_symptoms"],
                "explanation": shap_explanation

            },

            "meta": {

                "time_ms": round(inference, 2)

            }

        }

    except Exception as e:

        logger.error(f"Predict error: {e}")

        return {

            "engine": ENGINE,

            "request_id": request_id,

            "status": "error"

        }