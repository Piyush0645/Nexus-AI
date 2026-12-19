from typing import Literal

from fastapi import (
    APIRouter,
    HTTPException,
    Depends
)

from pydantic import BaseModel, Field
from pymongo.errors import PyMongoError

from auth_dependency import get_current_user

from conversation_service import (
    create_conversation,
    get_conversations,
    get_messages,
    save_message,
    rename_conversation,
    delete_conversation
)


router = APIRouter(
    prefix="/conversations",
    tags=["Conversations"]
)


# Request models
class ConversationRequest(BaseModel):

    title: str = Field(
        default="New Chat",
        min_length=1,
        max_length=100
    )


class Source(BaseModel):

    page: int = Field(ge=1)
    chunk_id: int
    score: float


class MessageRequest(BaseModel):

    role: Literal["user", "assistant"]

    content: str = Field(
        min_length=1,
        max_length=100000
    )

    message_type: Literal[
        "text",
        "image",
        "vision",
        "pdf"
    ] = "text"

    sources: list[Source] = Field(
        default_factory=list,
        max_length=20
    )

    filename: str | None = Field(
        default=None,
        max_length=255
    )


class RenameRequest(BaseModel):

    title: str = Field(
        min_length=1,
        max_length=100
    )


def database_error():

    return HTTPException(
        status_code=503,
        detail="Database is unavailable."
    )


def conversation_error(error):

    message = str(error)

    return HTTPException(
        status_code=404
        if message == "Conversation not found."
        else 400,
        detail=message
    )


# Create conversation
@router.post("", status_code=201)
def create_chat(
    request: ConversationRequest,
    user: dict = Depends(get_current_user)
):

    try:

        title = request.title.strip()

        if not title:
            raise ValueError("Title cannot be empty.")

        return create_conversation(
            user_id=user["id"],
            title=title
        )

    except ValueError as e:
        raise conversation_error(e)

    except PyMongoError:
        raise database_error()


# Get user's conversations
@router.get("")
def list_chats(
    user: dict = Depends(get_current_user)
):

    try:

        return get_conversations(
            user_id=user["id"]
        )

    except PyMongoError:
        raise database_error()


# Retrieve conversation messages
@router.get("/{conversation_id}/messages")
def list_messages(
    conversation_id: str,
    user: dict = Depends(get_current_user)
):

    try:

        return get_messages(
            conversation_id=conversation_id,
            user_id=user["id"]
        )

    except ValueError as e:
        raise conversation_error(e)

    except PyMongoError:
        raise database_error()


# Save message
@router.post(
    "/{conversation_id}/messages",
    status_code=201
)
def add_message(
    conversation_id: str,
    request: MessageRequest,
    user: dict = Depends(get_current_user)
):

    try:

        return save_message(
            conversation_id=conversation_id,
            user_id=user["id"],
            role=request.role,
            content=request.content,
            message_type=request.message_type,
            sources=[
                source.model_dump()
                for source in request.sources
            ],
            filename=request.filename
        )

    except ValueError as e:
        raise conversation_error(e)

    except PyMongoError:
        raise database_error()


# Rename conversation
@router.patch("/{conversation_id}")
def rename_chat(
    conversation_id: str,
    request: RenameRequest,
    user: dict = Depends(get_current_user)
):

    try:

        return rename_conversation(
            conversation_id=conversation_id,
            new_title=request.title,
            user_id=user["id"]
        )

    except ValueError as e:
        raise conversation_error(e)

    except PyMongoError:
        raise database_error()


# Delete conversation
@router.delete("/{conversation_id}")
def delete_chat(
    conversation_id: str,
    user: dict = Depends(get_current_user)
):

    try:

        return delete_conversation(
            conversation_id=conversation_id,
            user_id=user["id"]
        )

    except ValueError as e:
        raise conversation_error(e)

    except PyMongoError:
        raise database_error()