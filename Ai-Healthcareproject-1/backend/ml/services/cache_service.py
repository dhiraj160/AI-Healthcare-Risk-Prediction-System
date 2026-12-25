import hashlib
import json
import time
import threading
from collections import OrderedDict

from utils.logger import setup_logger


logger = setup_logger()


class PredictionCache:
    """
    Advanced in-memory cache for ML predictions.

    Features:
    - thread safe
    - TTL expiration
    - LRU eviction
    - automatic cleanup
    - cache statistics
    """

    def __init__(
        self,
        ttl=300,
        max_size=500,
        cleanup_interval=120
    ):

        self.ttl = ttl
        self.max_size = max_size
        self.cleanup_interval = cleanup_interval

        self.cache = OrderedDict()
        self.lock = threading.Lock()

        self.last_cleanup = time.time()

        # metrics
        self.cache_hits = 0
        self.cache_misses = 0
        self.evictions = 0


    # ------------------------------------------------
    # Cache Key Generator
    # ------------------------------------------------

    def _key(self, data):

        raw = json.dumps(data, sort_keys=True)

        return hashlib.sha256(raw.encode()).hexdigest()


    # ------------------------------------------------
    # Get From Cache
    # ------------------------------------------------

    def get(self, data):

        key = self._key(data)

        with self.lock:

            record = self.cache.get(key)

            if not record:
                self.cache_misses += 1
                return None

            if time.time() > record["expires"]:

                del self.cache[key]
                self.cache_misses += 1

                return None

            # move to end (LRU)
            self.cache.move_to_end(key)

            self.cache_hits += 1

            return record["value"]


    # ------------------------------------------------
    # Store In Cache
    # ------------------------------------------------

    def set(self, data, value):

        key = self._key(data)

        with self.lock:

            if key in self.cache:

                self.cache.move_to_end(key)

            self.cache[key] = {

                "value": value,
                "expires": time.time() + self.ttl
            }

            # LRU eviction
            if len(self.cache) > self.max_size:

                oldest = next(iter(self.cache))
                del self.cache[oldest]

                self.evictions += 1

                logger.info("Cache eviction triggered")

            self._cleanup()


    # ------------------------------------------------
    # Cleanup Expired Entries
    # ------------------------------------------------

    def _cleanup(self):

        now = time.time()

        if now - self.last_cleanup < self.cleanup_interval:
            return

        expired_keys = [

            key for key, record in self.cache.items()

            if now > record["expires"]
        ]

        for key in expired_keys:
            del self.cache[key]

        self.last_cleanup = now

        if expired_keys:

            logger.info(
                f"Cache cleanup removed {len(expired_keys)} expired entries"
            )


    # ------------------------------------------------
    # Invalidate Cache
    # ------------------------------------------------

    def invalidate(self, data):

        key = self._key(data)

        with self.lock:

            if key in self.cache:
                del self.cache[key]

                logger.info("Cache entry invalidated")


    # ------------------------------------------------
    # Clear Entire Cache
    # ------------------------------------------------

    def clear(self):

        with self.lock:

            size = len(self.cache)

            self.cache.clear()

            logger.info(f"Cache cleared ({size} entries)")


    # ------------------------------------------------
    # Cache Metrics
    # ------------------------------------------------

    def stats(self):

        return {

            "entries": len(self.cache),

            "cache_hits": self.cache_hits,

            "cache_misses": self.cache_misses,

            "evictions": self.evictions,

            "ttl_seconds": self.ttl,

            "max_size": self.max_size
        }


# global instance
prediction_cache = PredictionCache()