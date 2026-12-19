from datetime import datetime, timezone
from bson import ObjectId

from database import (
    conversations_collection,
    messages_collection
)


def current_time():
    return datetime.now(timezone.utc)


def serialize_document(document):

    if document is None:
        return None

    result = {}

    for key, value in document.items():

        if isinstance(value, ObjectId):
            result[key] = str(value)

        elif isinstance(value, datetime):
            result[key] = value.isoformat()

        else:
            result[key] = value

    return result


def generate_title(message):

    title = " ".join(message.split())

    if not title:
        return "New Chat"

    if len(title) > 50:
        return title[:50] + "..."

    return title


# Verify conversation ownership
def find_conversation(conversation_id, user_id):

    if not ObjectId.is_valid(conversation_id):
        raise ValueError("Conversation not found.")

    conversation = conversations_collection.find_one({
        "_id": ObjectId(conversation_id),
        "user_id": user_id
    })

    if conversation is None:
        raise ValueError("Conversation not found.")

    return conversation


# Create private conversation
def create_conversation(user_id, title="New Chat"):

    now = current_time()

    conversation = {
        "user_id": user_id,
        "title": title,
        "created_at": now,
        "updated_at": now
    }

    result = conversations_collection.insert_one(
        conversation
    )

    conversation["_id"] = result.inserted_id

    return serialize_document(conversation)


# Retrieve user's conversations
def get_conversations(user_id):

    conversations = conversations_collection.find({
        "user_id": user_id
    }).sort("updated_at", -1)

    return [
        serialize_document(conversation)
        for conversation in conversations
    ]


# Save message
def save_message(
    conversation_id,
    user_id,
    role,
    content,
    message_type="text",
    sources=None,
    filename=None
):

    conversation = find_conversation(
        conversation_id,
        user_id
    )

    if role not in ("user", "assistant"):
        raise ValueError("Invalid message role.")

    if not isinstance(content, str) or not content.strip():
        raise ValueError("Invalid message content.")

    now = current_time()

    message = {
        "conversation_id": ObjectId(conversation_id),
        "user_id": user_id,
        "role": role,
        "content": content,
        "message_type": message_type,
        "sources": sources or [],
        "filename": filename,
        "created_at": now
    }

    result = messages_collection.insert_one(message)

    message["_id"] = result.inserted_id

    update_data = {
        "updated_at": now
    }

    if (
        role == "user"
        and conversation["title"] == "New Chat"
    ):

        update_data["title"] = generate_title(content)

    conversations_collection.update_one(
        {
            "_id": ObjectId(conversation_id),
            "user_id": user_id
        },
        {
            "$set": update_data
        }
    )

    return serialize_document(message)


# Retrieve private messages
def get_messages(conversation_id, user_id):

    find_conversation(
        conversation_id,
        user_id
    )

    messages = messages_collection.find({
        "conversation_id": ObjectId(conversation_id),
        "user_id": user_id
    }).sort([
        ("created_at", 1),
        ("_id", 1)
    ])

    return [
        serialize_document(message)
        for message in messages
    ]


# Rename conversation
def rename_conversation(
    conversation_id,
    new_title,
    user_id
):

    find_conversation(
        conversation_id,
        user_id
    )

    new_title = new_title.strip()

    if not new_title:
        raise ValueError("Title cannot be empty.")

    if len(new_title) > 100:
        raise ValueError("Title is too long.")

    conversations_collection.update_one(
        {
            "_id": ObjectId(conversation_id),
            "user_id": user_id
        },
        {
            "$set": {
                "title": new_title,
                "updated_at": current_time()
            }
        }
    )

    return {
        "message": "Conversation renamed successfully."
    }


# Delete conversation
def delete_conversation(conversation_id, user_id):

    find_conversation(
        conversation_id,
        user_id
    )

    messages_collection.delete_many({
        "conversation_id": ObjectId(conversation_id),
        "user_id": user_id
    })

    conversations_collection.delete_one({
        "_id": ObjectId(conversation_id),
        "user_id": user_id
    })

    return {
        "message": "Conversation deleted successfully."
    }