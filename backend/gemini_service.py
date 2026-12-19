import os

from google import genai
from google.genai import types
from google.genai import errors
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

client = genai.Client(
    api_key=api_key,
    http_options=types.HttpOptions(
        api_version="v1beta",
        timeout=30000,
        retry_options=types.HttpRetryOptions(
            attempts=1
        )
    )
)

MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash"
]


def generate_response(prompt, history=None):

    if history is None:
        history = []

    conversation = []

    # Convert conversation into Gemini format
    for message in history[-20:]:

        role = (
            "model"
            if message["role"] == "assistant"
            else "user"
        )

        conversation.append(
            types.Content(
                role=role,
                parts=[
                    types.Part.from_text(
                        text=message["content"]
                    )
                ]
            )
        )

    # Add current user message
    conversation.append(
        types.Content(
            role="user",
            parts=[
                types.Part.from_text(text=prompt)
            ]
        )
    )

    last_error = None

    for model in MODELS:

        try:

            print(f"Trying Gemini model: {model}", flush=True)

            response = client.models.generate_content(
                model=model,
                contents=conversation,
                config=types.GenerateContentConfig(
                    system_instruction=(
                        "You are Nexus AI, a helpful AI assistant. "
                        "Remember conversation context and use Markdown."
                    ),
                    max_output_tokens=1500
                )
            )

            if response.text:

                print(f"Success: {model}")

                return response.text

        except errors.APIError as e:

            last_error = e

            print(f"Model failed: {model}")
            print(f"Error: {e}")

            if e.code not in (
                404, 429, 500, 502, 503, 504
            ):
                raise

        except Exception as e:

            last_error = e

            print(f"Error: {e}")

    raise RuntimeError(
        "All Gemini models are currently unavailable."
    ) from last_error


if __name__ == "__main__":

    try:

        result = generate_response("What is Python?")

        print("Nexus AI:", result)

    except Exception as e:

        print("Error:", e)