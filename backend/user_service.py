from datetime import datetime, timezone

from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from database import users_collection

from auth_service import (
    hash_password,
    verify_password
)


# Return public user information
def serialize_user(user):

    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"],
        "created_at": user["created_at"].isoformat()
    }


# Register new user
def register_user(name, email, password):

    name = name.strip()
    email = email.strip().lower()

    if not name:
        raise ValueError("Name cannot be empty.")

    existing_user = users_collection.find_one({
        "email": email
    })

    if existing_user:
        raise ValueError("Email is already registered.")

    user = {
        "name": name,
        "email": email,
        "password_hash": hash_password(password),
        "created_at": datetime.now(timezone.utc)
    }

    try:

        result = users_collection.insert_one(user)

    except DuplicateKeyError:

        raise ValueError(
            "Email is already registered."
        )

    user["_id"] = result.inserted_id

    return serialize_user(user)


# Authenticate user
def authenticate_user(email, password):

    email = email.strip().lower()

    user = users_collection.find_one({
        "email": email
    })

    if not user:
        return None

    if not verify_password(
        password,
        user["password_hash"]
    ):
        return None

    return serialize_user(user)


# Retrieve user by ID
def get_user_by_id(user_id):

    if not ObjectId.is_valid(user_id):
        return None

    user = users_collection.find_one({
        "_id": ObjectId(user_id)
    })

    if not user:
        return None

    return serialize_user(user)