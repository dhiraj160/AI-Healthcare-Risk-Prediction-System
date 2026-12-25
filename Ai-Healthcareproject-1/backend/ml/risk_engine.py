import math


# -----------------------------------
# DISEASE RULES
# weight = importance
# -----------------------------------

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
        "overeating_days": 3,
        "exercise_days": 1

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


# -----------------------------------
# NORMALIZE
# -----------------------------------

def normalize_score(score):

    return 1 / (1 + math.exp(-score))


# -----------------------------------
# MAIN ENGINE
# -----------------------------------

def calculate_disease_risk(input_data):

    symptoms = input_data.get(
        "symptoms",
        {}
    )

    results = []

    for disease, rules in DISEASE_RULES.items():

        total_weight = sum(
            rules.values()
        )

        score = 0
        matched = 0
        duration_bonus = 0

        for symptom, weight in rules.items():

            days = symptoms.get(
                symptom,
                0
            )

            if days > 0:

                matched += 1

                duration_factor = min(
                    days / 15,
                    1
                )

                score += (
                    weight
                    * duration_factor
                )

                duration_bonus += min(
                    days / 30,
                    0.3
                )

        if total_weight == 0:
            risk = 0

        else:

            base = score / total_weight

            risk = base + duration_bonus


        # -------------------
        # NONLINEAR SCALE
        # -------------------

        risk = risk ** 0.7


        # -------------------
        # MATCH BONUS
        # -------------------

        if matched >= 3:
            risk += 0.05

        if matched >= 5:
            risk += 0.1

        if matched >= 6:
            risk += 0.1


        # -------------------
        # PENALTY
        # -------------------

        if matched <= 1:
            risk *= 0.5


        # -------------------
        # CLAMP
        # -------------------

        risk = max(
            0,
            min(
                risk,
                1
            )
        )


        results.append(

            (
                disease,
                {
                    "risk": round(
                        risk,
                        3
                    ),
                    "matched_symptoms": matched
                }
            )

        )


    # -------------------
    # SORT
    # -------------------

    results.sort(
        key=lambda x: x[1]["risk"],
        reverse=True
    )

    return results