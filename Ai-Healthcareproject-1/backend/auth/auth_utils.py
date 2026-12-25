import jwt
import bcrypt

from datetime import datetime, timedelta

from config import Config
from utils.logger import setup_logger


logger = setup_logger()


class AuthManager:
    """
    Handles authentication logic
    - password hashing
    - password verification
    - JWT token generation
    - JWT decoding
    """

    def __init__(self):

        self.secret = Config.JWT_SECRET
        self.algorithm = "HS256"
        self.expiry_hours = 24

        logger.info("AuthManager initialized")


    # ------------------------------------------------
    # Password Hashing
    # ------------------------------------------------

    def hash_password(self, password: str) -> str:

        salt = bcrypt.gensalt()

        hashed = bcrypt.hashpw(password.encode(), salt)

        return hashed.decode()


    # ------------------------------------------------
    # Password Verification
    # ------------------------------------------------

    def verify_password(self, password: str, hashed_password: str) -> bool:

        return bcrypt.checkpw(
            password.encode(),
            hashed_password.encode()
        )


    # ------------------------------------------------
    # Generate JWT Token
    # ------------------------------------------------

    def generate_token(self, user_id):

        payload = {

            "user_id": user_id,

            "exp": datetime.utcnow() + timedelta(hours=self.expiry_hours),

            "iat": datetime.utcnow()

        }

        token = jwt.encode(
            payload,
            self.secret,
            algorithm=self.algorithm
        )

        return token


    # ------------------------------------------------
    # Decode JWT Token
    # ------------------------------------------------

    def decode_token(self, token):

        try:

            payload = jwt.decode(
                token,
                self.secret,
                algorithms=[self.algorithm]
            )

            return payload

        except jwt.ExpiredSignatureError:

            logger.warning("Token expired")
            return None

        except jwt.InvalidTokenError:

            logger.warning("Invalid token")
            return None


# Singleton
auth_manager = AuthManager()


# Public functions used by routes

def hash_password(password):
    return auth_manager.hash_password(password)


def verify_password(password, hashed):
    return auth_manager.verify_password(password, hashed)


def generate_token(user_id):
    return auth_manager.generate_token(user_id)


def decode_token(token):
    return auth_manager.decode_token(token)