import re
from typing import Dict, List, Any

from utils.logger import setup_logger

logger = setup_logger()


class ValidationError(Exception):
    """
    Custom validation exception
    """

    def __init__(self, message: str, field: str = None):

        self.message = message
        self.field = field

        super().__init__(message)


# -----------------------------------------------------
# Email Validator
# -----------------------------------------------------

class EmailValidator:

    RFC_REGEX = re.compile(
        r"(^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$)"
    )

    BLOCKED_DOMAINS = {
        "tempmail.com",
        "mailinator.com",
        "10minutemail.com"
    }

    @classmethod
    def validate(cls, email: str) -> bool:

        if not email:
            raise ValidationError("Email cannot be empty", "email")

        if not cls.RFC_REGEX.match(email):
            raise ValidationError("Invalid email format", "email")

        domain = email.split("@")[1]

        if domain in cls.BLOCKED_DOMAINS:
            raise ValidationError("Disposable email not allowed", "email")

        return True


# -----------------------------------------------------
# Password Validator
# -----------------------------------------------------

class PasswordValidator:

    MIN_LENGTH = 8
    MAX_LENGTH = 128

    @classmethod
    def validate(cls, password: str) -> bool:

        if not password:
            raise ValidationError("Password cannot be empty", "password")

        if len(password) < cls.MIN_LENGTH:
            raise ValidationError(
                f"Password must be at least {cls.MIN_LENGTH} characters",
                "password"
            )

        if len(password) > cls.MAX_LENGTH:
            raise ValidationError("Password too long", "password")

        if not re.search(r"[A-Z]", password):
            raise ValidationError(
                "Password must contain uppercase letter",
                "password"
            )

        if not re.search(r"[a-z]", password):
            raise ValidationError(
                "Password must contain lowercase letter",
                "password"
            )

        if not re.search(r"\d", password):
            raise ValidationError(
                "Password must contain number",
                "password"
            )

        if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", password):
            raise ValidationError(
                "Password must contain special character",
                "password"
            )

        return True


# -----------------------------------------------------
# Schema Validation Engine
# -----------------------------------------------------

class SchemaValidator:
    """
    Flexible input schema validation
    """

    def __init__(self, schema: Dict[str, Any]):

        self.schema = schema

    def validate(self, data: Dict[str, Any]):

        errors = []

        for field, rules in self.schema.items():

            value = data.get(field)

            if rules.get("required") and value is None:
                errors.append(f"{field} is required")
                continue

            if value is None:
                continue

            validator = rules.get("validator")

            if validator:

                try:
                    validator(value)
                except ValidationError as e:
                    errors.append(e.message)

        if errors:

            logger.warning(f"Validation errors: {errors}")

            raise ValidationError(", ".join(errors))

        return True


# -----------------------------------------------------
# Public functions used by routes
# -----------------------------------------------------

def validate_email(email: str):

    return EmailValidator.validate(email)


def validate_password(password: str):

    return PasswordValidator.validate(password)


def validate_input(data: Dict[str, Any], required_fields: List[str]):

    missing = [f for f in required_fields if f not in data]

    if missing:

        logger.warning(f"Missing required fields: {missing}")

        raise ValidationError(
            f"Missing required fields: {', '.join(missing)}"
        )

    return True


# -----------------------------------------------------
# Example schema builder
# -----------------------------------------------------

def user_registration_schema():

    return SchemaValidator({

        "email": {
            "required": True,
            "validator": validate_email
        },

        "password": {
            "required": True,
            "validator": validate_password
        }

    })