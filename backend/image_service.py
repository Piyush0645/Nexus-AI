
import os
import base64
import requests

from urllib.parse import quote
from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("POLLINATIONS_API_KEY", "").strip()

MODEL = "black-forest-labs/flux.1-schnell"

BASE_URL = "https://gen.pollinations.ai/image/"


def generate_image(prompt):

    if not prompt.strip():
        raise ValueError("Image prompt cannot be empty.")

    if not API_KEY:
        raise RuntimeError(
            "Pollinations API key is not configured."
        )

    encoded_prompt = quote(prompt.strip(), safe="")

    url = BASE_URL + encoded_prompt

    headers = {
        "Authorization": f"Bearer {API_KEY}"
    }

    params = {
        "model": MODEL,
        "width": 768,
        "height": 768
    }

    try:

        print("Generating image...", flush=True)

        response = requests.get(
            url,
            headers=headers,
            params=params,
            timeout=(15, 120),
            allow_redirects=False
        )

        print(
            "Image API status:",
            response.status_code,
            flush=True
        )

        if response.status_code == 401:
            raise RuntimeError(
                "Invalid Pollinations API key."
            )

        if response.status_code == 402:
            raise RuntimeError(
                "Pollinations credits exhausted."
            )

        if response.status_code == 429:
            raise RuntimeError(
                "Image generation rate limit reached."
            )

        if response.status_code != 200:
            raise RuntimeError(
                f"Image API returned HTTP {response.status_code}."
            )

        mime_type = response.headers.get(
            "Content-Type", ""
        ).split(";")[0].strip().lower()

        if mime_type not in (
            "image/jpeg",
            "image/png",
            "image/webp"
        ):
            raise RuntimeError(
                "API did not return a valid image."
            )

        encoded_image = base64.b64encode(
            response.content
        ).decode("utf-8")

        print("Image generated successfully!")

        return {
            "image": encoded_image,
            "mime_type": mime_type,
            "model": MODEL,
            "provider": "Pollinations AI"
        }

    except requests.exceptions.Timeout:
        raise RuntimeError(
            "Image generation timed out."
        ) from None

    except requests.exceptions.RequestException:
        raise RuntimeError(
            "Unable to connect to image generation API."
        ) from None


if __name__ == "__main__":

    try:

        result = generate_image(
            "A futuristic sports car with purple neon lights"
        )

        extensions = {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp"
        }

        extension = extensions[result["mime_type"]]

        filename = f"generated_image.{extension}"

        with open(filename, "wb") as file:
            file.write(
                base64.b64decode(result["image"])
            )

        print(f"Image saved as: {filename}")

    except Exception as e:

        print("Image Generation Error:", e)
