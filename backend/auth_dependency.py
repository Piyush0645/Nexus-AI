from fastapi import Depends, HTTPException

from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)

from pymongo.errors import PyMongoError

from auth_service import decode_access_token
from user_service import get_user_by_id


security = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(
        security
    )
):

    unauthorized_error = HTTPException(
        status_code=401,
        detail="Invalid or expired access token.",
        headers={
            "WWW-Authenticate": "Bearer"
        }
    )

    if credentials is None:

        raise unauthorized_error

    token = credentials.credentials

    user_id = decode_access_token(token)

    if not user_id:

        raise unauthorized_error

    try:

        user = get_user_by_id(user_id)

    except PyMongoError:

        raise HTTPException(
            status_code=503,
            detail="Database is unavailable."
        )

    if not user:

        raise unauthorized_error

    return user