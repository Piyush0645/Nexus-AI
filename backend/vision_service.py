import os
import io

from PIL import Image
from google import genai
from google.genai import types
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

# Initialize Gemini client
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

# Multimodal models to test
MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash"
]

MAX_IMAGE_SIZE = 5 * 1024 * 1024


# Analyze uploaded image
def analyze_image(image_bytes, prompt):

    if not image_bytes:
        raise ValueError("Image is empty.")

    if len(image_bytes) > MAX_IMAGE_SIZE:
        raise ValueError(
            "Image size must be below 5 MB."
        )

    # Validate and process image
    try:

        with Image.open(io.BytesIO(image_bytes)) as image:

            if image.format not in (
                "JPEG", "PNG", "WEBP"
            ):
                raise ValueError(
                    "Unsupported image format."
                )

            image.thumbnail((1600, 1600))

            image = image.convert("RGB")

            buffer = io.BytesIO()

            image.save(
                buffer,
                format="JPEG",
                quality=90
            )

            processed_image = buffer.getvalue()

    except Exception as e:

        raise ValueError(
            "Invalid or unsupported image."
        ) from e

    if not prompt.strip():

        prompt = "Describe this image in detail."

    last_error = None

    # Try available AI models
    for model in MODELS:

        try:

            print(
                f"Trying vision model: {model}",
                flush=True
            )

            response = client.models.generate_content(
                model=model,

                contents=[
                    types.Part.from_bytes(
                        data=processed_image,
                        mime_type="image/jpeg"
                    ),
                    prompt
                ],

                config=types.GenerateContentConfig(

                    system_instruction=(
                        "You are Nexus AI, an intelligent "
                        "image understanding assistant. "
                        "Analyze images accurately and "
                        "answer using clear Markdown. "
                        "Do not invent details that "
                        "are not visible."
                    ),

                    max_output_tokens=2048
                )
            )

            if response.text:

                print(f"Success: {model}")

                return response.text

        except Exception as e:

            last_error = e

            print(f"Model failed: {model}")
            print(f"Error: {e}")

    raise RuntimeError(
        "All vision models are unavailable."
    ) from last_error


# Independent testing
if __name__ == "__main__":

    try:

        print("Starting image analysis...")

        with open(
            "generated_image.jpg", "rb"
        ) as file:

            image_bytes = file.read()

        result = analyze_image(
            image_bytes,
            "Describe this image in detail."
        )

        print("\nNexus AI:\n")
        print(result)

    except Exception as e:

        print("Vision Error:", e)