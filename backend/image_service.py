import requests
import base64
from urllib.parse import quote


# Pollinations Image Generation API
BASE_URL = "https://image.pollinations.ai/prompt/"


def generate_image(prompt):

    if not prompt.strip():
        raise ValueError("Image prompt cannot be empty.")

    try:

        print("Connecting to Pollinations AI...")

        encoded_prompt = quote(prompt, safe="")

        url = BASE_URL + encoded_prompt

        params = {
            "width": 768,
            "height": 768
        }

        print("Generating image...", flush=True)

        response = requests.get(
            url,
            params=params,
            timeout=120
        )

        response.raise_for_status()

        mime_type = response.headers.get(
            "Content-Type", ""
        ).split(";")[0]

        if not mime_type.startswith("image/"):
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
            "model": "sana",
            "provider": "Pollinations AI"
        }

    except requests.exceptions.Timeout:

        raise RuntimeError(
            "Image generation timed out."
        )

    except requests.exceptions.RequestException as e:

        raise RuntimeError(
            f"Image generation failed: {e}"
        ) from e


# Independent image generation test
if __name__ == "__main__":

    try:

        result = generate_image(
            "A beautiful futuristic city with "
            "purple neon lights, cinematic lighting, "
            "highly detailed digital art"
        )

        image_bytes = base64.b64decode(
            result["image"]
        )

        extensions = {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp"
        }

        extension = extensions.get(
            result["mime_type"], "img"
        )

        filename = f"generated_image.{extension}"

        with open(filename, "wb") as file:

            file.write(image_bytes)

        print(f"Image saved as: {filename}")

    except Exception as e:

        print("Image Generation Error:", e)