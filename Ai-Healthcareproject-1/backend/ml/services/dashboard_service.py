from datetime import datetime, timedelta
from collections import Counter, defaultdict
from statistics import mean

from database import predictions_collection
from ml.model_monitor import get_monitoring_report

from utils.logger import setup_logger

logger = setup_logger()


class DashboardAnalyticsService:
    """
    Generates analytics data for system dashboard and
    healthcare monitoring insights.
    """

    def __init__(self):
        pass


    # ------------------------------------------------
    # Total predictions count
    # ------------------------------------------------

    def total_predictions(self):

        return predictions_collection.count_documents({})


    # ------------------------------------------------
    # Disease distribution
    # ------------------------------------------------

    def disease_distribution(self):

        records = predictions_collection.find({}, {"predicted_disease": 1})

        diseases = [r["predicted_disease"] for r in records]

        counter = Counter(diseases)

        return dict(counter)


    # ------------------------------------------------
    # Average confidence per disease
    # ------------------------------------------------

    def average_confidence(self):

        records = list(
            predictions_collection.find({}, {
                "predicted_disease": 1,
                "confidence": 1
            })
        )

        disease_scores = defaultdict(list)

        for r in records:

            disease_scores[r["predicted_disease"]].append(
                r["confidence"]
            )

        averages = {}

        for disease, scores in disease_scores.items():

            averages[disease] = round(mean(scores), 3)

        return averages


    # ------------------------------------------------
    # Daily prediction trend
    # ------------------------------------------------

    def prediction_trend(self, days=30):

        since = datetime.utcnow() - timedelta(days=days)

        records = predictions_collection.find({

            "timestamp": {"$gte": since}

        })

        trend = defaultdict(int)

        for r in records:

            day = r["timestamp"].strftime("%Y-%m-%d")

            trend[day] += 1

        return dict(trend)


    # ------------------------------------------------
    # High risk predictions
    # ------------------------------------------------

    def high_risk_cases(self):

        records = predictions_collection.find({

            "confidence": {"$gte": 0.75}

        })

        return len(list(records))


    # ------------------------------------------------
    # Disease risk leaderboard
    # ------------------------------------------------

    def disease_risk_leaderboard(self):

        records = list(
            predictions_collection.find({
                "predicted_disease": 1,
                "confidence": 1
            })
        )

        disease_scores = defaultdict(list)

        for r in records:

            disease_scores[r["predicted_disease"]].append(
                r["confidence"]
            )

        leaderboard = []

        for disease, scores in disease_scores.items():

            leaderboard.append({

                "disease": disease,

                "average_risk": round(mean(scores), 3),

                "cases": len(scores)

            })

        leaderboard.sort(
            key=lambda x: x["average_risk"],
            reverse=True
        )

        return leaderboard


    # ------------------------------------------------
    # System monitoring metrics
    # ------------------------------------------------

    def system_metrics(self):

        return get_monitoring_report()


    # ------------------------------------------------
    # Generate full dashboard report
    # ------------------------------------------------

    def generate_dashboard(self):

        return {

            "system_summary": {

                "total_predictions": self.total_predictions(),

                "high_risk_cases": self.high_risk_cases(),

                "generated_at": datetime.utcnow()

            },

            "disease_distribution": self.disease_distribution(),

            "average_confidence": self.average_confidence(),

            "prediction_trend": self.prediction_trend(),

            "disease_risk_leaderboard": self.disease_risk_leaderboard(),

            "system_metrics": self.system_metrics()

        }


# ------------------------------------------------
# Singleton instance
# ------------------------------------------------

_dashboard_service = DashboardAnalyticsService()


# ------------------------------------------------
# Public API
# ------------------------------------------------

def get_dashboard_analytics():

    return _dashboard_service.generate_dashboard()