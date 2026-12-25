import time
import threading
from collections import OrderedDict, deque
from datetime import datetime, timedelta, timezone

from pymongo import ReturnDocument
from utils.logger import setup_logger

logger = setup_logger()


class RateLimiter:
    """
    Production-grade rate limiter:
    - Uses shared MongoDB atomic counters (with TTL index) when DB is available
      so limits persist across restarts and multiple Gunicorn workers.
    - Falls back gracefully to a thread-safe, bounded in-memory sliding window
      with burst control when DB is offline.
    """

    def __init__(
        self,
        max_requests=20,
        window_seconds=60,
        burst_limit=5,
        cleanup_interval=300,
        max_tracked_keys=10000,
    ):
        self.max_requests = max_requests
        self.window = window_seconds
        self.burst_limit = burst_limit
        self.max_tracked_keys = max_tracked_keys

        self.requests = OrderedDict()
        self.lock = threading.Lock()
        self.last_cleanup = time.time()
        self.cleanup_interval = cleanup_interval
        self._ttl_ensured = False

        self.total_requests = 0
        self.blocked_requests = 0

    def _check_mongo_limit(self, user_id: str):
        """Attempt shared atomic rate-limit check in MongoDB. Returns None if DB unavailable."""
        try:
            from database.database import get_db

            db = get_db()
            if db is None:
                return None

            col = db["rate_limits"]
            if not self._ttl_ensured:
                col.create_index("expires_at", expireAfterSeconds=0)
                self._ttl_ensured = True

            now = datetime.now(timezone.utc)
            bucket = int(now.timestamp() // self.window)
            key = f"{user_id}:{bucket}"
            expires_at = now + timedelta(seconds=self.window + 5)

            doc = col.find_one_and_update(
                {"_id": key},
                {
                    "$inc": {"count": 1},
                    "$setOnInsert": {"expires_at": expires_at},
                },
                upsert=True,
                return_document=ReturnDocument.AFTER,
            )
            return doc["count"] <= self.max_requests
        except Exception:
            return None

    def is_allowed(self, user_id):
        now = time.time()

        with self.lock:
            self.total_requests += 1

        # Prefer shared DB counter when available
        shared_allowed = self._check_mongo_limit(str(user_id))
        if shared_allowed is not None:
            if not shared_allowed:
                with self.lock:
                    self.blocked_requests += 1
                logger.warning(f"Rate limit exceeded (shared) for {user_id}")
            return shared_allowed

        # Bounded in-memory sliding window fallback
        with self.lock:
            request_times = self.requests.get(user_id)
            if request_times is None:
                request_times = deque()
                self.requests[user_id] = request_times
            self.requests.move_to_end(user_id)

            while len(self.requests) > self.max_tracked_keys:
                self.requests.popitem(last=False)

            while request_times and now - request_times[0] > self.window:
                request_times.popleft()

            if len(request_times) >= self.max_requests:
                self.blocked_requests += 1
                logger.warning(f"Rate limit exceeded for user {user_id}")
                return False

            if len(request_times) >= self.burst_limit:
                if now - request_times[-self.burst_limit] < 1:
                    self.blocked_requests += 1
                    return False

            request_times.append(now)
            self._cleanup(now)
            return True

    def _cleanup(self, now):
        if now - self.last_cleanup < self.cleanup_interval:
            return

        inactive_users = [
            user
            for user, timestamps in self.requests.items()
            if not timestamps or now - timestamps[-1] > self.window
        ]
        for user in inactive_users:
            del self.requests[user]

        self.last_cleanup = now

    def reset_user(self, user_id):
        with self.lock:
            if user_id in self.requests:
                del self.requests[user_id]
                logger.info(f"Rate limit reset for user {user_id}")

    def metrics(self):
        return {
            "total_requests": self.total_requests,
            "blocked_requests": self.blocked_requests,
            "active_users": len(self.requests),
            "max_requests": self.max_requests,
            "window_seconds": self.window,
        }

    def update_limits(self, max_requests=None, window=None):
        with self.lock:
            if max_requests:
                self.max_requests = max_requests
            if window:
                self.window = window
            logger.info("Rate limiter configuration updated")


# Global instance
rate_limiter = RateLimiter()
