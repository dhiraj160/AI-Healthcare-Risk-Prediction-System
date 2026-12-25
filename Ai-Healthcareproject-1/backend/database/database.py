import time
from datetime import datetime, timezone
from urllib.parse import parse_qsl, urlsplit, urlunsplit

import dns.version
import pymongo
from pymongo import MongoClient
from pymongo.errors import (
    AutoReconnect,
    ConfigurationError,
    ConnectionFailure,
    InvalidURI,
    OperationFailure,
    PyMongoError,
    ServerSelectionTimeoutError,
)
from pymongo.server_api import ServerApi

from config import Config
from utils.logger import setup_logger


logger = setup_logger()


_client = None
_db = None
_last_error = None


RETRYABLE_ERRORS = (
    AutoReconnect,
    ConnectionFailure,
    ServerSelectionTimeoutError,
)

INVALID_TLS_OPTIONS = {
    "tlsallowinvalidcertificates",
    "sslallowinvalidcertificates",
    "tlsinsecure",
}


def _utcnow():
    return datetime.now(timezone.utc)


def _mask_value(value):
    if not value:
        return ""

    if len(value) <= 4:
        return "****"

    return f"{value[:2]}****{value[-2:]}"


def redact_mongo_uri(uri):
    try:
        parsed = urlsplit(uri)
    except Exception:
        return "<invalid MongoDB URI>"

    netloc = parsed.netloc

    if "@" in netloc:
        credentials, host = netloc.rsplit("@", 1)
        username = credentials.split(":", 1)[0]
        netloc = f"{_mask_value(username)}:****@{host}"

    return urlunsplit(
        (
            parsed.scheme,
            netloc,
            parsed.path,
            parsed.query,
            parsed.fragment,
        )
    )


def validate_mongo_uri(uri):
    if not uri:
        raise ConfigurationError(
            "MONGO_URI is not configured. Create "
            f"{Config.MONGO_ENV_FILE} from {Config.MONGO_ENV_EXAMPLE_FILE}, "
            "or set MONGO_URI in the process environment."
        )

    parsed = urlsplit(uri)

    if parsed.scheme not in {"mongodb", "mongodb+srv"}:
        raise ConfigurationError(
            "MONGO_URI must start with mongodb:// or mongodb+srv://"
        )

    if not parsed.hostname:
        raise ConfigurationError("MONGO_URI is missing the MongoDB host.")

    if parsed.scheme == "mongodb+srv" and parsed.port is not None:
        raise ConfigurationError(
            "mongodb+srv URI must not include a port. Use clusterName.mongodb.net only."
        )

    if parsed.scheme == "mongodb+srv" and not parsed.hostname.endswith(".mongodb.net"):
        logger.warning(
            "Mongo SRV host does not end with .mongodb.net: %s",
            parsed.hostname,
        )

    if not parsed.username:
        logger.warning("Mongo URI has no username. Atlas usually requires one.")

    if parsed.path in {"", "/"}:
        logger.warning(
            "Mongo URI has no default database path. Falling back to DB_NAME=%s",
            Config.DB_NAME,
        )
    else:
        uri_db_name = parsed.path.lstrip("/").split("/", 1)[0]
        if uri_db_name and uri_db_name != Config.DB_NAME:
            logger.warning(
                "Mongo URI database (%s) differs from DB_NAME (%s). Using DB_NAME.",
                uri_db_name,
                Config.DB_NAME,
            )

    query_options = {key.lower(): value for key, value in parse_qsl(parsed.query)}
    unsafe_tls_options = INVALID_TLS_OPTIONS.intersection(query_options)

    if unsafe_tls_options:
        raise ConfigurationError(
            "Remove unsafe TLS options from MONGO_URI: "
            + ", ".join(sorted(unsafe_tls_options))
        )


def _mongo_client_options():
    return {
        "server_api": ServerApi("1"),
        "serverSelectionTimeoutMS": Config.MONGO_TIMEOUT_MS,
        "connectTimeoutMS": Config.MONGO_CONNECT_TIMEOUT_MS,
        "socketTimeoutMS": Config.MONGO_SOCKET_TIMEOUT_MS,
        "maxPoolSize": Config.MONGO_MAX_POOL_SIZE,
        "minPoolSize": Config.MONGO_MIN_POOL_SIZE,
        "retryWrites": Config.MONGO_RETRY_WRITES,
        "appname": Config.MONGO_APP_NAME,
    }


def _close_client(client):
    try:
        if client:
            client.close()
    except Exception as exc:
        logger.warning("Mongo client cleanup failed: %s", exc)


def _is_retryable_error(exc):
    return isinstance(exc, RETRYABLE_ERRORS)


def init_db():
    global _client
    global _db
    global _last_error

    if _db is not None:
        return _db

    validate_mongo_uri(Config.MONGO_URI)

    redacted_uri = redact_mongo_uri(Config.MONGO_URI)
    attempts = max(1, Config.MONGO_RETRY_ATTEMPTS)

    logger.info("Connecting MongoDB Atlas: %s", redacted_uri)
    logger.info(
        "PyMongo=%s dnspython=%s",
        pymongo.version,
        dns.version.version,
    )

    for attempt in range(1, attempts + 1):
        client = None

        try:
            logger.info("MongoDB connection attempt %s/%s", attempt, attempts)

            client = MongoClient(
                Config.MONGO_URI,
                **_mongo_client_options(),
            )

            client.admin.command("ping")

            _client = client
            _db = client[Config.DB_NAME]
            _last_error = None

            logger.info("MongoDB connected -> %s", Config.DB_NAME)

            return _db

        except (InvalidURI, ConfigurationError) as exc:
            _close_client(client)
            _client = None
            _db = None
            _last_error = str(exc)

            logger.error("Mongo configuration error: %s", exc)
            return None

        except (PyMongoError, OSError) as exc:
            _close_client(client)
            _client = None
            _db = None
            _last_error = str(exc)

            logger.error(
                "Mongo connection attempt %s/%s failed: %s",
                attempt,
                attempts,
                exc,
            )

            if attempt >= attempts or not _is_retryable_error(exc):
                break

            time.sleep(Config.MONGO_RETRY_DELAY_SECONDS)

        except Exception as exc:
            _close_client(client)
            _client = None
            _db = None
            _last_error = str(exc)

            logger.error("Unexpected DB error: %s", exc)
            break

    logger.error(
        "MongoDB unavailable after %s attempt(s). Check Atlas IP access list, "
        "database user credentials, cluster status, DNS/SRV resolution, and TLS/network inspection.",
        attempts,
    )

    return None


def get_db():
    if _db is None:
        logger.warning("DB not ready. Reconnecting...")

        db = init_db()

        if db is None:
            raise RuntimeError("Database not initialized")

    return _db


def get_client():
    if _client is None:
        get_db()

    return _client


def predictions_collection():
    return get_db()["predictions"]


def users_collection():
    return get_db()["users"]


def reports_collection():
    return get_db()["reports"]


def save_prediction(user_id, disease, confidence, features=None):
    try:
        document = {
            "user_id": user_id,
            "predicted_disease": disease,
            "confidence": float(confidence),
            "features": features or {},
            "created_at": _utcnow(),
        }

        result = predictions_collection().insert_one(document)

        logger.info("Prediction saved: %s", result.inserted_id)

        return str(result.inserted_id)

    except Exception as exc:
        logger.error("save_prediction failed: %s", exc)
        return None


def save_user(data):
    try:
        data["created_at"] = _utcnow()

        result = users_collection().insert_one(data)

        logger.info("User saved: %s", result.inserted_id)

        return str(result.inserted_id)

    except Exception as exc:
        logger.error("save_user failed: %s", exc)
        return None


def get_user(user_id):
    try:
        return users_collection().find_one({"user_id": user_id})

    except Exception as exc:
        logger.error("get_user failed: %s", exc)
        return None


def db_status():
    status = {
        "status": "down",
        "database": Config.DB_NAME,
        "uri": redact_mongo_uri(Config.MONGO_URI),
        "pymongo": pymongo.version,
        "dnspython": dns.version.version,
    }

    try:
        client = get_client()
        client.admin.command("ping")

        status.update(
            {
                "status": "ok",
                "server_selection_timeout_ms": Config.MONGO_TIMEOUT_MS,
                "last_error": None,
            }
        )

    except OperationFailure as exc:
        status["error"] = "MongoDB operation failed"
        status["details"] = str(exc)

    except Exception as exc:
        status["error"] = "MongoDB health check failed"
        status["details"] = str(exc)
        status["last_error"] = _last_error

    return status


def close_db():
    global _client
    global _db

    try:
        if _client:
            _client.close()
            logger.info("MongoDB connection closed")

        _client = None
        _db = None

    except Exception as exc:
        logger.error("Close DB error: %s", exc)
