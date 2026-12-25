from datetime import datetime
from statistics import mean
from collections import defaultdict
from typing import List, Dict

from database.database import get_db
from utils.logger import setup_logger

logger = setup_logger()


class PatientTimelineService:
    """
    Advanced service responsible for analyzing
    patient prediction history and health trends.
    """

    def __init__(self):

        logger.info("PatientTimelineService initialized")

    # -------------------------------------------------
    # Get predictions collection safely
    # -------------------------------------------------

    def _get_collection(self):

        db = get_db()

        return db["predictions"]

    # -------------------------------------------------
    # Fetch prediction history
    # -------------------------------------------------

    def _fetch_history(self, user_id: str) -> List[Dict]:

        try:

            collection = self._get_collection()

            cursor = collection.find(
                {"user_id": user_id},
                {"_id": 0}
            ).sort("timestamp", 1)

            return list(cursor)

        except Exception as e:

            logger.error(f"Failed to fetch history for {user_id}: {e}")

            return []

    # -------------------------------------------------
    # Build chronological timeline
    # -------------------------------------------------

    def build_timeline(self, user_id: str) -> List[Dict]:

        history = self._fetch_history(user_id)

        return [

            {
                "date": record.get("timestamp"),
                "disease": record.get("predicted_disease"),
                "confidence": record.get("confidence")
            }

            for record in history

        ]

    # -------------------------------------------------
    # Analyze disease trends
    # -------------------------------------------------

    def analyze_trends(self, user_id: str) -> Dict:

        history = self._fetch_history(user_id)

        disease_scores = defaultdict(list)

        for record in history:

            disease = record.get("predicted_disease")
            confidence = record.get("confidence")

            if disease and confidence is not None:

                disease_scores[disease].append(confidence)

        trends = {}

        for disease, scores in disease_scores.items():

            trends[disease] = {

                "average_risk": round(mean(scores), 3),
                "max_risk": round(max(scores), 3),
                "min_risk": round(min(scores), 3),
                "observations": len(scores)

            }

        return trends

    # -------------------------------------------------
    # Detect health direction
    # -------------------------------------------------

    def detect_health_direction(self, user_id: str) -> str:

        history = self._fetch_history(user_id)

        if len(history) < 2:

            return "insufficient_data"

        first_conf = history[0]["confidence"]
        last_conf = history[-1]["confidence"]

        delta = last_conf - first_conf

        if delta < -0.02:

            return "improving"

        elif delta > 0.02:

            return "deteriorating"

        else:

            return "stable"

    # -------------------------------------------------
    # Compute overall health score
    # -------------------------------------------------

    def compute_health_score(self, user_id: str) -> float:

        history = self._fetch_history(user_id)

        if not history:

            return 100.0

        avg_conf = mean([x["confidence"] for x in history])

        health_score = max(0, 100 - (avg_conf * 100))

        return round(health_score, 2)

    # -------------------------------------------------
    # Detect abnormal spikes
    # -------------------------------------------------

    def detect_risk_spikes(self, user_id: str) -> List[Dict]:

        history = self._fetch_history(user_id)

        spikes = []

        for record in history:

            if record.get("confidence", 0) > 0.85:

                spikes.append({

                    "timestamp": record.get("timestamp"),
                    "disease": record.get("predicted_disease"),
                    "risk": record.get("confidence")

                })

        return spikes

    # -------------------------------------------------
    # Generate full analytics report
    # -------------------------------------------------

    def generate_full_report(self, user_id: str) -> Dict:

        try:

            timeline = self.build_timeline(user_id)

            trends = self.analyze_trends(user_id)

            direction = self.detect_health_direction(user_id)

            health_score = self.compute_health_score(user_id)

            spikes = self.detect_risk_spikes(user_id)

            return {

                "timeline": timeline,
                "trends": trends,
                "health_direction": direction,
                "health_score": health_score,
                "risk_spikes": spikes,
                "generated_at": datetime.utcnow().isoformat()

            }

        except Exception as e:

            logger.error(f"Timeline report generation failed: {e}")

            return {"error": "timeline_analysis_failed"}


# -------------------------------------------------
# Singleton instance
# -------------------------------------------------

_timeline_service = PatientTimelineService()


# -------------------------------------------------
# Public API
# -------------------------------------------------

def get_patient_timeline(user_id: str):

    return _timeline_service.generate_full_report(user_id)