import os
import jwt

from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from pwdlib import PasswordHash
from jwt.exceptions import InvalidTokenError


load_dotenv()


# JWT configuration
SECRET_KEY = os.getenv("JWT_SECRET_KEY")

ALGORITHM = os.getenv(
    "JWT_ALGORITHM",
    "HS256"
)

ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv(
        "ACCESS_TOKEN_EXPIRE_MINUTES",
        "1440"
    )
)


if not SECRET_KEY or len(SECRET_KEY) < 32:

    raise ValueError(
        "JWT_SECRET_KEY is missing or too short."
    )


if ALGORITHM != "HS256":

    raise ValueError(
        "Unsupported JWT algorithm."
    )


# Password hashing configuration
password_hash = PasswordHash.recommended()


# Hash user password
def hash_password(password: str):

    return password_hash.hash(password)


# Verify user password
def verify_password(
    plain_password: str,
    hashed_password: str
):

    return password_hash.verify(
        plain_password,
        hashed_password
    )


# Generate JWT access token
def create_access_token(user_id: str):

    now = datetime.now(timezone.utc)

    expire = now + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": expire
    }

    token = jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return token


# Decode and validate JWT token
def decode_access_token(token: str):

    try:

        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            options={
                "require": ["sub", "iat", "exp"]
            }
        )

        user_id = payload.get("sub")

        if not user_id:

            return None

        return user_id

    except InvalidTokenError:

        return None


# Independent authentication test
if __name__ == "__main__":

    print("Testing password hashing...")

    test_password = "LocalTestPassword123!"

    hashed = hash_password(test_password)

    print(
        "Password hashing successful:",
        hashed != test_password
    )

    print(
        "Correct password:",
        verify_password(
            test_password,
            hashed
        )
    )

    print(
        "Incorrect password:",
        verify_password(
            "WrongPassword",
            hashed
        )
    )

    print("\nTesting JWT token...")

    token = create_access_token(
        "test_user_123"
    )

    print(
        "Token generated:",
        bool(token)
    )

    print(
        "Decoded user ID:",
        decode_access_token(token)
    )

    print(
        "Invalid token:",
        decode_access_token("invalid-token")
    )

    print("\nAuthentication Service Ready!")