import logging
import os
import sys
from logging.handlers import RotatingFileHandler
from datetime import datetime


BASE_DIR = os.path.dirname(
    os.path.dirname(
        os.path.abspath(__file__)
    )
)

LOG_DIR = os.path.join(BASE_DIR, "logs")

os.makedirs(LOG_DIR, exist_ok=True)

LOG_FILE = os.path.join(
    LOG_DIR,
    "ai_healthcare.log"
)


class StructuredFormatter(logging.Formatter):

    def format(self, record):

        timestamp = datetime.utcnow().isoformat()

        message = record.getMessage()

        message = message.encode(
            "utf-8",
            errors="ignore"
        ).decode("utf-8")

        return (
            f"{timestamp} | "
            f"{record.levelname} | "
            f"{record.name} | "
            f"{message}"
        )


def setup_logger(name="AIHealthcareLogger"):

    logger = logging.getLogger(name)

    if logger.handlers:
        return logger

    logger.setLevel(logging.INFO)


    formatter = StructuredFormatter()


    console_handler = logging.StreamHandler(
        sys.stdout
    )

    console_handler.setLevel(logging.INFO)

    console_handler.setFormatter(formatter)


    file_handler = RotatingFileHandler(

        LOG_FILE,

        maxBytes=5 * 1024 * 1024,

        backupCount=5,

        encoding="utf-8"

    )

    file_handler.setLevel(logging.INFO)

    file_handler.setFormatter(formatter)


    logger.addHandler(console_handler)

    logger.addHandler(file_handler)


    logger.propagate = False

    return logger


def log_performance(logger, operation, duration):

    try:

        logger.info(
            f"PERFORMANCE | {operation} | {duration:.4f}s"
        )

    except Exception:
        pass


def log_error(logger, error_message):

    try:

        logger.error(
            f"ERROR | {error_message}"
        )

    except Exception:
        pass