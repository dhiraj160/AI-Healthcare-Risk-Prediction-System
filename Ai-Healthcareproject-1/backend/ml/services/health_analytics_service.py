from collections import Counter, defaultdict
from datetime import datetime
import time
from utils.logger import setup_logger


logger = setup_logger()


class HealthAnalytics:
    """
    Advanced analytics service for AI healthcare predictions.

    Tracks:
    - Prediction history
    - Disease distribution
    - Time-based analytics
    - Trends
    - System activity
    """

    def __init__(self):

        self.predictions = []

        self.timestamps = []

        self.disease_counter = Counter()

        self.hourly_distribution = defaultdict(int)

        self.start_time = time.time()


    # -----------------------------------------
    # Record prediction
    # -----------------------------------------

    def record(self, disease):

        now = datetime.utcnow()

        self.predictions.append(disease)

        self.timestamps.append(now)

        self.disease_counter[disease] += 1

        hour_key = now.strftime("%Y-%m-%d %H")

        self.hourly_distribution[hour_key] += 1

        logger.info(f"Analytics recorded prediction: {disease}")


    # -----------------------------------------
    # Total predictions
    # -----------------------------------------

    def total_predictions(self):

        return len(self.predictions)


    # -----------------------------------------
    # Top diseases
    # -----------------------------------------

    def top_diseases(self, n=5):

        return self.disease_counter.most_common(n)


    # -----------------------------------------
    # Disease distribution
    # -----------------------------------------

    def disease_distribution(self):

        return dict(self.disease_counter)


    # -----------------------------------------
    # Hourly trend
    # -----------------------------------------

    def hourly_trend(self):

        return dict(self.hourly_distribution)


    # -----------------------------------------
    # Prediction velocity
    # -----------------------------------------

    def predictions_per_minute(self):

        if not self.timestamps:

            return 0

        duration = (
            self.timestamps[-1] - self.timestamps[0]
        ).total_seconds()

        if duration == 0:

            return len(self.timestamps)

        return round(len(self.timestamps) / (duration / 60), 2)


    # -----------------------------------------
    # System uptime
    # -----------------------------------------

    def uptime(self):

        return round(time.time() - self.start_time, 2)


    # -----------------------------------------
    # Trend detection
    # -----------------------------------------

    def trending_disease(self):

        if not self.disease_counter:

            return None

        return self.disease_counter.most_common(1)[0][0]


    # -----------------------------------------
    # Dashboard data
    # -----------------------------------------

    def dashboard(self):

        return {

            "system_uptime_seconds": self.uptime(),

            "total_predictions": self.total_predictions(),

            "top_diseases": self.top_diseases(),

            "disease_distribution": self.disease_distribution(),

            "prediction_velocity_per_min": self.predictions_per_minute(),

            "trending_disease": self.trending_disease(),

            "hourly_activity": self.hourly_trend(),

            "generated_at": datetime.utcnow().isoformat()

        }


# ------------------------------------------------
# Singleton analytics service
# ------------------------------------------------

analytics = HealthAnalytics()