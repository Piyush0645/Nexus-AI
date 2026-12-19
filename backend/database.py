import os

from pymongo import MongoClient
from pymongo.errors import PyMongoError
from dotenv import load_dotenv


# Load environment variables
load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI")

DATABASE_NAME = os.getenv(
    "DATABASE_NAME",
    "nexus_ai"
)


# Validate connection string
if not MONGODB_URI:
    raise ValueError(
        "MONGODB_URI is missing in the .env file."
    )


# Create MongoDB client
client = MongoClient(
    MONGODB_URI,
    serverSelectionTimeoutMS=10000
)


# Select database
db = client[DATABASE_NAME]


# Database collections
users_collection = db["users"]

conversations_collection = db["conversations"]

messages_collection = db["messages"]


# Test database connection
def connect_database():

    try:

        client.admin.command("ping")

        print("MongoDB connected successfully!")
        print("Database:", DATABASE_NAME)

        return True

    except PyMongoError as e:

        print("MongoDB connection failed:", e)

        return False


# Create database indexes
def create_indexes():

    users_collection.create_index(
        "email",
        unique=True
    )

    conversations_collection.create_index([
        ("user_id", 1),
        ("updated_at", -1)
    ])

    messages_collection.create_index([
        ("conversation_id", 1),
        ("created_at", 1)
    ])

    print("Database indexes created successfully!")


# Independent testing
if __name__ == "__main__":

    try:

        if connect_database():

            create_indexes()

            print("\nNexus AI Database Ready!")

            print(
                "Collections:",
                db.list_collection_names()
            )

    except Exception as e:

        print("Database Error:", e)

    finally:

        client.close()