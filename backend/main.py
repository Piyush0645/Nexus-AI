import os
from dotenv import load_dotenv
from security_middleware import SecurityMiddleware

load_dotenv()

from typing import Literal
from uuid import uuid4
from threading import Lock
from collections import OrderedDict

from fastapi import (
    FastAPI,
    HTTPException,
    UploadFile,
    File,
    Form,
    Depends
)

from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from groq_service import generate_groq_response
from gemini_service import generate_response
from image_service import generate_image
from vision_service import analyze_image
from rag_service import process_pdf, generate_rag_answer

from conversation_routes import router as conversation_router
from auth_routes import router as auth_router
from auth_dependency import get_current_user


app = FastAPI(
    title="Nexus AI",
    description="Secure Multimodal AI Assistant with Hybrid RAG",
    version="1.0.0"
)


MAX_IMAGE_SIZE = 5 * 1024 * 1024
MAX_PDF_SIZE = 10 * 1024 * 1024
MAX_DOCUMENTS = 5

documents = OrderedDict()

document_lock = Lock()
rag_lock = Lock()


# CORS
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]

allowed_origins.extend(
    origin.strip().rstrip("/")
    for origin in os.getenv("FRONTEND_ORIGIN", "").split(",")
    if origin.strip()
)

allowed_origins = list(dict.fromkeys(allowed_origins))

app.add_middleware(SecurityMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Register routers
app.include_router(auth_router)
app.include_router(conversation_router)


# Request models
class ChatMessage(BaseModel):

    role: Literal["user", "assistant"]

    content: str = Field(
        max_length=20000
    )


class ChatRequest(BaseModel):

    message: str = Field(
        min_length=1,
        max_length=20000
    )

    history: list[ChatMessage] = Field(
        default_factory=list,
        max_length=20
    )


class ImageRequest(BaseModel):

    prompt: str = Field(
        min_length=1,
        max_length=2000
    )


class PDFQuestion(BaseModel):

    document_id: str

    question: str = Field(
        min_length=1,
        max_length=4000
    )


# Public home endpoint
@app.get("/")
def home():

    return {
        "message": "Welcome to Nexus AI",
        "status": "Running",
        "version": "1.0.0"
    }


# Public health endpoint
@app.get("/health")
def health():

    return {
        "status": "healthy"
    }


# Protected text chat
@app.post("/chat")
def chat(
    request: ChatRequest,
    user: dict = Depends(get_current_user)
):

    prompt = request.message.strip()

    if not prompt:

        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty."
        )

    history = [
        msg.model_dump()
        for msg in request.history[-20:]
    ]

    try:

        response = generate_groq_response(
            prompt,
            history
        )

        if not response:
            raise RuntimeError("Empty response")

        return {
            "response": response,
            "provider": "Groq"
        }

    except Exception as e:

        print("Groq Error:", type(e).__name__)

    try:

        response = generate_response(
            prompt,
            history
        )

        if not response:
            raise RuntimeError("Empty response")

        return {
            "response": response,
            "provider": "Gemini"
        }

    except Exception as e:

        print("Gemini Error:", type(e).__name__)

    raise HTTPException(
        status_code=503,
        detail="AI services are temporarily unavailable."
    )


# Protected image generation
@app.post("/generate-image")
def create_image(
    request: ImageRequest,
    user: dict = Depends(get_current_user)
):

    prompt = request.prompt.strip()

    if not prompt:

        raise HTTPException(
            status_code=400,
            detail="Invalid image prompt."
        )

    try:

        return generate_image(prompt)

    except Exception as e:

        print("Image Error:", type(e).__name__)

        raise HTTPException(
            status_code=502,
            detail="Unable to generate image."
        )


# Protected image understanding
@app.post("/analyze-image")
def understand_image(
    file: UploadFile = File(...),
    prompt: str = Form(""),
    user: dict = Depends(get_current_user)
):

    allowed_types = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ]

    try:

        if file.content_type not in allowed_types:

            raise HTTPException(
                status_code=400,
                detail="Unsupported image format."
            )

        if len(prompt) > 4000:

            raise HTTPException(
                status_code=400,
                detail="Prompt is too long."
            )

        image_bytes = file.file.read(
            MAX_IMAGE_SIZE + 1
        )

        if len(image_bytes) > MAX_IMAGE_SIZE:

            raise HTTPException(
                status_code=413,
                detail="Image must be below 5 MB."
            )

        response = analyze_image(
            image_bytes,
            prompt
        )

        return {
            "response": response,
            "provider": "Gemini Vision"
        }

    except HTTPException:
        raise

    except ValueError as e:

        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception as e:

        print("Vision Error:", type(e).__name__)

        raise HTTPException(
            status_code=502,
            detail="Unable to analyze image."
        )

    finally:

        file.file.close()


# Protected PDF upload
@app.post("/upload-pdf")
def upload_pdf(
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user)
):

    try:

        if (
            not file.filename
            or not file.filename.lower().endswith(".pdf")
        ):

            raise HTTPException(
                status_code=400,
                detail="Only PDF files are supported."
            )

        pdf_bytes = file.file.read(
            MAX_PDF_SIZE + 1
        )

        if len(pdf_bytes) > MAX_PDF_SIZE:

            raise HTTPException(
                status_code=413,
                detail="PDF must be below 10 MB."
            )

        if not pdf_bytes.startswith(b"%PDF-"):

            raise HTTPException(
                status_code=400,
                detail="Invalid PDF file."
            )

        with rag_lock:

            document = process_pdf(pdf_bytes)

        document_id = str(uuid4())

        document["filename"] = file.filename

        # Assign PDF ownership
        document["user_id"] = user["id"]

        with document_lock:

            documents[document_id] = document

            while len(documents) > MAX_DOCUMENTS:

                documents.popitem(last=False)

        return {
            "message": "PDF processed successfully.",
            "document_id": document_id,
            "filename": file.filename,
            "total_pages": document["total_pages"],
            "total_chunks": len(document["chunks"])
        }

    except HTTPException:
        raise

    except ValueError as e:

        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception as e:

        print("PDF Error:", type(e).__name__)

        raise HTTPException(
            status_code=500,
            detail="Unable to process PDF."
        )

    finally:

        file.file.close()


# Protected PDF questions
@app.post("/ask-pdf")
def ask_pdf(
    request: PDFQuestion,
    user: dict = Depends(get_current_user)
):

    question = request.question.strip()

    if not question:

        raise HTTPException(
            status_code=400,
            detail="Invalid question."
        )

    with document_lock:

        document = documents.get(
            request.document_id
        )

        # Verify PDF ownership
        if (
            document is None
            or document["user_id"] != user["id"]
        ):

            raise HTTPException(
                status_code=404,
                detail="Document not found or expired."
            )

        documents.move_to_end(
            request.document_id
        )

    try:

        with rag_lock:

            result = generate_rag_answer(
                question,
                document
            )

        return {
            "response": result["answer"],
            "sources": result["sources"],
            "filename": document["filename"],
            "provider": "Nexus Hybrid RAG"
        }

    except Exception as e:

        print("RAG Error:", type(e).__name__)

        raise HTTPException(
            status_code=502,
            detail="Unable to generate document answer."
        )


# Protected PDF removal
@app.delete("/document/{document_id}")
def remove_document(
    document_id: str,
    user: dict = Depends(get_current_user)
):

    with document_lock:

        document = documents.get(document_id)

        if (
            document is None
            or document["user_id"] != user["id"]
        ):

            raise HTTPException(
                status_code=404,
                detail="Document not found."
            )

        documents.pop(document_id)

    return {
        "message": "Document removed."
    }
