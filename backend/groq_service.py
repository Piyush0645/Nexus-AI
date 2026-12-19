import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("GROQ_API_KEY")

client = Groq(
    api_key=api_key,
    timeout=20.0,
    max_retries=0
)

# Primary and backup models
MODELS = [
    "openai/gpt-oss-20b",
    "openai/gpt-oss-120b",
    "qwen/qwen3.8-27b"
]

SYSTEM_PROMPT = """
You are Nexus AI, a helpful and intelligent AI assistant.

Provide accurate, clear and well-formatted responses.

Remember the context of the current conversation.

Use Markdown for headings, lists and code examples.
"""


# Generate AI response with conversation memory
def generate_groq_response(prompt, history=None):

    if history is None:
        history = []

    conversation = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT
        }
    ]

    # Add previous conversation
    conversation.extend(history[-20:])

    # Add latest user message
    conversation.append({
        "role": "user",
        "content": prompt
    })

    last_error = None

    for model in MODELS:

        try:

            print(f"Trying Groq model: {model}", flush=True)

            response = client.chat.completions.create(
                model=model,
                messages=conversation,
                temperature=0.7,
                max_completion_tokens=2048
            )

            answer = response.choices[0].message.content

            if answer and answer.strip():

                print(f"Success: {model}", flush=True)

                return answer

        except Exception as e:

            last_error = e

            print(f"Model failed: {model}")
            print(f"Error: {e}")

    raise RuntimeError(
        "All Groq models are currently unavailable."
    ) from last_error


# Independent memory test
if __name__ == "__main__":

    try:

        history = [
            {
                "role": "user",
                "content": "My name is Piyush."
            },
            {
                "role": "assistant",
                "content": "Hello Piyush!"
            }
        ]

        result = generate_groq_response(
            "What is my name?",
            history
        )

        print("Nexus AI:", result)

    except Exception as e:

        print("Error:", e)