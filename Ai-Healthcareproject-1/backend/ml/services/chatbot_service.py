import re
from datetime import datetime

from ml.services.recommendation_service import recommendation_engine
from ml.services.timeline_service import get_patient_timeline
from utils.logger import setup_logger

logger = setup_logger()


class HealthChatbotService:
    """
    AI Healthcare Chatbot

    Capabilities
    ------------
    • Intent detection
    • Disease explanation
    • Symptom guidance
    • Recommendation assistance
    • Patient history timeline
    • Health prediction guidance
    """

    def __init__(self):

        # Intent detection patterns
        self.intent_patterns = {

            "greeting": r"\b(hi|hello|hey|good morning|good evening)\b",

            "prediction_help":
                r"\b(predict|prediction|check disease|diagnosis)\b",

            "symptoms":
                r"\b(symptoms|pain|sick|fever|fatigue)\b",

            "diabetes":
                r"\b(diabetes|blood sugar)\b",

            "heart":
                r"\b(heart|cardiac|chest pain)\b",

            "hypertension":
                r"\b(hypertension|blood pressure)\b",

            "obesity":
                r"\b(obesity|overweight)\b",

            "kidney":
                r"\b(kidney|renal)\b",

            "liver":
                r"\b(liver)\b",

            "recommendation":
                r"\b(diet|exercise|improve health|recommend)\b",

            "history":
                r"\b(history|previous results|timeline)\b"
        }

        # Disease explanations
        self.disease_info = {

            "diabetes":
                "Diabetes is a metabolic disorder where the body "
                "cannot properly regulate blood sugar levels.",

            "heart":
                "Heart disease refers to conditions affecting the "
                "heart and blood vessels.",

            "hypertension":
                "Hypertension is high blood pressure that increases "
                "risk of heart attack and stroke.",

            "obesity":
                "Obesity is excessive body fat that raises risk of "
                "many diseases including diabetes.",

            "kidney":
                "Kidney disease affects the kidneys' ability to "
                "filter waste from the blood.",

            "liver":
                "Liver disease impacts detoxification and metabolic "
                "functions of the body."
        }

    # --------------------------------------------------
    # Intent Detection
    # --------------------------------------------------

    def detect_intent(self, message):

        message = message.lower()

        for intent, pattern in self.intent_patterns.items():

            if re.search(pattern, message):
                return intent

        return "unknown"

    # --------------------------------------------------
    # Greeting Response
    # --------------------------------------------------

    def greeting_response(self):

        return {

            "response":
                "Hello! I'm your AI health assistant. "
                "I can explain diseases, analyze symptoms, "
                "and guide you through health predictions.",

            "timestamp": datetime.utcnow().isoformat()
        }

    # --------------------------------------------------
    # Disease Explanation
    # --------------------------------------------------

    def disease_explanation(self, disease):

        explanation = self.disease_info.get(

            disease,

            "I can explain diseases like diabetes, heart disease, "
            "hypertension, obesity, kidney disease, and liver disease."
        )

        return {

            "response": explanation,

            "timestamp": datetime.utcnow().isoformat()
        }

    # --------------------------------------------------
    # Symptom Guidance
    # --------------------------------------------------

    def symptom_guidance(self):

        return {

            "response":
                "If you are experiencing symptoms such as fatigue, "
                "chest pain, excessive thirst, or frequent urination, "
                "you can use the prediction feature to evaluate "
                "possible health risks.",

            "action": "Use /predict endpoint",

            "timestamp": datetime.utcnow().isoformat()
        }

    # --------------------------------------------------
    # Recommendation Guidance
    # --------------------------------------------------

    def recommendation_help(self, disease):

        try:

            recommendations = recommendation_engine.generate(disease)

            return {

                "response":
                    f"Here are health recommendations for {disease}.",

                "recommendations": recommendations,

                "timestamp": datetime.utcnow().isoformat()
            }

        except Exception as e:

            logger.error(f"Recommendation error: {e}")

            return {

                "response":
                    "Unable to fetch recommendations currently."
            }

    # --------------------------------------------------
    # Patient History
    # --------------------------------------------------

    def patient_history(self, user_id):

        timeline = get_patient_timeline(user_id)

        return {

            "response": "Here is your health timeline.",

            "timeline": timeline,

            "timestamp": datetime.utcnow().isoformat()
        }

    # --------------------------------------------------
    # Main Chatbot Engine
    # --------------------------------------------------

    def chat(self, user_id, message):

        try:

            intent = self.detect_intent(message)

            logger.info(f"Chatbot intent detected: {intent}")

            if intent == "greeting":
                return self.greeting_response()

            if intent == "symptoms":
                return self.symptom_guidance()

            if intent in self.disease_info:
                return self.disease_explanation(intent)

            if intent == "recommendation":
                return self.recommendation_help("diabetes")

            if intent == "history":
                return self.patient_history(user_id)

            if intent == "prediction_help":

                return {

                    "response":
                        "You can use the disease prediction feature "
                        "to analyze your symptoms.",

                    "action": "POST /predict",

                    "timestamp": datetime.utcnow().isoformat()
                }

            return {

                "response":
                    "I'm here to help with health questions. "
                    "Ask about symptoms, diseases, or predictions.",

                "timestamp": datetime.utcnow().isoformat()
            }

        except Exception as e:

            logger.error(f"Chatbot error: {e}")

            return {

                "response":
                    "Sorry, I encountered an error while "
                    "processing your request."
            }


# --------------------------------------------------
# Singleton Instance
# --------------------------------------------------

_chatbot_service = HealthChatbotService()


# --------------------------------------------------
# Public API
# --------------------------------------------------

def chat_with_bot(user_id, message):

    return _chatbot_service.chat(user_id, message)