from fastapi import (
    APIRouter,
    HTTPException,
    Depends
)

from pydantic import (
    BaseModel,
    EmailStr,
    Field
)

from pymongo.errors import PyMongoError

from user_service import (
    register_user,
    authenticate_user
)

from auth_service import create_access_token

from auth_dependency import get_current_user


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# Registration request model
class RegisterRequest(BaseModel):

    name: str = Field(
        min_length=2,
        max_length=100
    )

    email: EmailStr

    password: str = Field(
        min_length=8,
        max_length=128
    )


# Login request model
class LoginRequest(BaseModel):

    email: EmailStr

    password: str = Field(
        min_length=1,
        max_length=128
    )


# Register API
@router.post("/register", status_code=201)
def register(request: RegisterRequest):

    try:

        user = register_user(
            request.name,
            str(request.email),
            request.password
        )

        return {
            "message": "Registration successful.",
            "user": user
        }

    except ValueError as e:

        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except PyMongoError:

        raise HTTPException(
            status_code=503,
            detail="Database is unavailable."
        )


# Login API
@router.post("/login")
def login(request: LoginRequest):

    try:

        user = authenticate_user(
            str(request.email),
            request.password
        )

        if not user:

            raise HTTPException(
                status_code=401,
                detail="Invalid email or password."
            )

        access_token = create_access_token(
            user["id"]
        )

        return {
            "message": "Login successful.",
            "access_token": access_token,
            "token_type": "bearer",
            "user": user
        }

    except PyMongoError:

        raise HTTPException(
            status_code=503,
            detail="Database is unavailable."
        )


# Current user profile API
@router.get("/me")
def current_user(
    user: dict = Depends(get_current_user)
):

    return user