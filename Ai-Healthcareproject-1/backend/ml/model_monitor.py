import time
from collections import defaultdict, Counter
from statistics import mean
from utils.logger import setup_logger

logger = setup_logger()
def record_error(error):
    logger.error(f"Prediction error: {error}")


class ModelMonitor:
    """
    AI model monitoring system.

    Tracks:
    - prediction counts
    - confidence statistics
    - inference latency
    - disease distribution
    - error events
    """

    def __init__(self):

        self.prediction_count = 0
        self.error_count = 0

        self.disease_counter = Counter()

        self.confidence_scores = defaultdict(list)

        self.inference_times = []

        self.start_time = time.time()


    # --------------------------------------
    # Record prediction
    # --------------------------------------

    def record_prediction(self, disease, confidence, inference_time):

        try:

            self.prediction_count += 1

            self.disease_counter[disease] += 1

            self.confidence_scores[disease].append(confidence)

            self.inference_times.append(inference_time)

        except Exception as e:

            logger.error(f"Monitoring error: {e}")


    # --------------------------------------
    # Record system error
    # --------------------------------------

    def record_error(error):
        from utils.logger import setup_logger
        logger = setup_logger()
        logger.error(f"Prediction error: {error}")


    # --------------------------------------
    # Calculate average confidence
    # --------------------------------------

    def get_average_confidence(self):

        averages = {}

        for disease, scores in self.confidence_scores.items():

            if scores:

                averages[disease] = round(mean(scores), 4)

        return averages


    # --------------------------------------
    # Average inference latency
    # --------------------------------------

    def get_average_latency(self):

        if not self.inference_times:
            return 0

        return round(mean(self.inference_times), 4)


    # --------------------------------------
    # System uptime
    # --------------------------------------

    def get_uptime(self):

        return round(time.time() - self.start_time, 2)


    # --------------------------------------
    # Monitoring summary
    # --------------------------------------

    def get_monitoring_report(self):

        report = {

            "total_predictions": self.prediction_count,

            "total_errors": self.error_count,

            "system_uptime_seconds": self.get_uptime(),

            "average_latency_ms": self.get_average_latency(),

            "disease_distribution": dict(self.disease_counter),

            "average_confidence_per_disease": self.get_average_confidence()

        }

        return report


# --------------------------------------
# Singleton monitor
# --------------------------------------

_monitor = ModelMonitor()


def record_prediction(disease, confidence, inference_time):

    _monitor.record_prediction(disease, confidence, inference_time)


def record_error():

    _monitor.record_error()


def get_monitoring_report():

    return _monitor.get_monitoring_report()