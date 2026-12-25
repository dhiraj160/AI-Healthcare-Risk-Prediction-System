import math


ENGINE_VERSION = "V4"


# =========================================================
# UTILS
# =========================================================

def sigmoid(x):

    try:
        return 1 / (1 + math.exp(-x))
    except:
        return 0.5


def clamp(v, a=0, b=1):

    return max(a, min(b, v))


# =========================================================
# NORMALIZE
# =========================================================

def normalize_key(k):

    if not isinstance(k, str):
        return ""

    k = k.strip().lower()
    k = k.replace(" ", "_")

    if not k.endswith("_days"):
        k += "_days"

    return k


# =========================================================
# SAFE NUMBER
# =========================================================

def to_number(v):

    if isinstance(v, bool):
        return 1 if v else 0

    if isinstance(v, (int, float)):
        return max(0, v)

    if isinstance(v, str):

        try:
            return int(v)
        except:
            return 1

    return 1


# =========================================================
# MAP
# =========================================================

def map_symptoms(symptoms):

    if not symptoms:
        return {}

    mapped = {}

    if isinstance(symptoms, dict):

        for k, v in symptoms.items():

            key = normalize_key(k)

            if key:
                mapped[key] = to_number(v)

        return mapped

    return {}


# =========================================================
# RULES
# =========================================================

DISEASE_RULES = {

    "diabetes": {
        "frequent_urination_days": 3,
        "excessive_thirst_days": 3,
        "fatigue_days": 1,
        "blurred_vision_days": 2,
        "slow_healing_wounds_days": 3,
        "weight_loss_days": 2
    },

    "heart": {
        "chest_pain_days": 4,
        "shortness_of_breath_days": 3,
        "palpitations_days": 3,
        "dizziness_days": 2,
        "arm_pain_days": 3,
        "fatigue_days": 1
    },

    "kidney": {
        "urination_change_days": 3,
        "swelling_legs_days": 3,
        "fatigue_days": 1,
        "nausea_days": 2,
        "muscle_cramps_days": 2,
        "sleep_problem_days": 1
    },

    "liver": {
        "jaundice_days": 4,
        "dark_urine_days": 3,
        "abdominal_pain_days": 3,
        "loss_of_appetite_days": 2,
        "fatigue_days": 1,
        "itching_days": 2
    },

    "obesity": {
        "fatigue_days": 1,
        "sleep_problem_days": 1,
        "snoring_days": 3,
        "joint_pain_days": 2,
        "shortness_of_breath_days": 3,
        "overeating_days": 3
    },

    "hypertension": {
        "headache_days": 3,
        "dizziness_days": 2,
        "nosebleeds_days": 3,
        "visual_changes_days": 3,
        "fatigue_days": 1,
        "chest_pressure_days": 3
    }

}


# =========================================================
# FINAL V4 ENGINE (FIXED)
# =========================================================

def calculate_disease_risk(input_data):

    symptoms = map_symptoms(
        input_data.get("symptoms", {})
    )

    lifestyle = input_data.get(
        "lifestyle", {}
    )

    age = input_data.get(
        "age", 40
    )

    results = []

    for disease, rules in DISEASE_RULES.items():

        total_weight = sum(rules.values())

        raw = 0
        matched = []
        severity = 0

        # --------------------
        # SYMPTOMS
        # --------------------

        for s, w in rules.items():

            days = symptoms.get(s, 0)

            if days <= 0:
                continue

            duration = clamp(
                math.log(days + 1) / math.log(10)
            )

            raw += w * duration

            matched.append(s)

            if days >= 5:
                severity += 0.04

        base = raw / total_weight if total_weight else 0

        # --------------------
        # LIFESTYLE
        # --------------------

        life = 0

        if lifestyle.get("smoking"):
            life += 0.06

        if lifestyle.get("alcohol"):
            life += 0.04

        if lifestyle.get("exercise") is False:
            life += 0.05

        # --------------------
        # AGE
        # --------------------

        age_factor = clamp(age / 200, 0, 0.12)

        # --------------------
        # PENALTY
        # --------------------

        penalty = 0

        m = len(matched)

        if m == 0:
            penalty += 0.6

        elif m == 1:
            penalty += 0.4

        elif m == 2:
            penalty += 0.25

        elif m == 3:
            penalty += 0.12

        elif m == 4:
            penalty += 0.05

        # --------------------
        # SCORE
        # --------------------

        score = (
            base * 0.75
            + severity * 0.7
            + life * 0.6
            + age_factor * 0.5
            - penalty
        )

        score = clamp(score)

        # strong curve

        score = score ** 1.1

        score = sigmoid(score * 5.5 - 2.7)

        # HIGH BOOST

        if m >= 5:
            score += 0.07

        if severity > 0.1:
            score += 0.04

        if age > 50:
            score += 0.03

        score = clamp(score)

        # --------------------
        # LEVEL
        # --------------------

        if score >= 0.85:
            level = "high"

        elif score >= 0.55:
            level = "medium"

        else:
            level = "low"

        results.append(

            (
                disease,
                {
                    "risk": round(score, 3),
                    "risk_level": level,
                    "matched_symptoms": matched,
                    "engine": ENGINE_VERSION
                }

            )

        )

    results.sort(
        key=lambda x: x[1]["risk"],
        reverse=True
    )

    return results