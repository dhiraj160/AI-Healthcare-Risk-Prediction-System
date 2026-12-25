from collections import defaultdict, deque
from datetime import datetime
import time
from utils.logger import setup_logger


logger = setup_logger()


class MonitoringService:
    """
    Advanced monitoring service for AI Healthcare backend.

    Tracks:
    - Predictions
    - Errors
    - Disease distribution
    - Request latency
    - Cache hits
    - Model usage
    - Throughput
    """

    def __init__(self):

        self.start_time = time.time()

        # Core metrics
        self.prediction_count = 0
        self.error_count = 0

        # Distribution metrics
        self.disease_counts = defaultdict(int)

        # Model usage tracking
        self.model_usage = defaultdict(int)

        # Cache statistics
        self.cache_hits = 0
        self.cache_misses = 0

        # Latency tracking
        self.latencies = deque(maxlen=1000)

        # Request timestamps for throughput
        self.request_times = deque(maxlen=1000)


    # ------------------------------------------------
    # Prediction tracking
    # ------------------------------------------------

    def record_prediction(self, disease, model=None, latency=None):

        self.prediction_count += 1

        self.disease_counts[disease] += 1

        if model:
            self.model_usage[model] += 1

        if latency:
            self.latencies.append(latency)

        self.request_times.append(time.time())

        logger.info(f"Prediction recorded for {disease}")


    # ------------------------------------------------
    # Error tracking
    # ------------------------------------------------

    def record_error(self):

        self.error_count += 1

        logger.warning("Prediction error recorded")


    # ------------------------------------------------
    # Cache tracking
    # ------------------------------------------------

    def record_cache_hit(self):

        self.cache_hits += 1


    def record_cache_miss(self):

        self.cache_misses += 1


    # ------------------------------------------------
    # Average latency
    # ------------------------------------------------

    def average_latency(self):

        if not self.latencies:
            return 0

        return sum(self.latencies) / len(self.latencies)


    # ------------------------------------------------
    # Throughput (requests per second)
    # ------------------------------------------------

    def throughput(self):

        now = time.time()

        window = [t for t in self.request_times if now - t < 60]

        return len(window) / 60


    # ------------------------------------------------
    # Uptime
    # ------------------------------------------------

    def uptime(self):

        return round(time.time() - self.start_time, 2)


    # ------------------------------------------------
    # Health status
    # ------------------------------------------------

    def health_status(self):

        error_rate = 0

        if self.prediction_count > 0:

            error_rate = self.error_count / self.prediction_count

        if error_rate > 0.2:
            return "CRITICAL"

        if error_rate > 0.05:
            return "WARNING"

        return "HEALTHY"


    # ------------------------------------------------
    # Full metrics snapshot
    # ------------------------------------------------

    def get_metrics(self):

        return {

            "system_status": self.health_status(),

            "total_predictions": self.prediction_count,

            "total_errors": self.error_count,

            "error_rate": round(
                self.error_count / self.prediction_count,
                4
            ) if self.prediction_count else 0,

            "disease_distribution": dict(self.disease_counts),

            "model_usage": dict(self.model_usage),

            "cache": {

                "hits": self.cache_hits,
                "misses": self.cache_misses

            },

            "performance": {

                "average_latency_ms": round(
                    self.average_latency() * 1000, 2
                ),

                "throughput_rps": round(
                    self.throughput(), 3
                )

            },

            "uptime_seconds": self.uptime(),

            "timestamp": datetime.utcnow().isoformat()

        }


# ------------------------------------------------
# Singleton monitor
# ------------------------------------------------

monitor = MonitoringService()