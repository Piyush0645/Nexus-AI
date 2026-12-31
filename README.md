# 🚀 Nexus AI – Intelligent AI Assistant

**Nexus AI** is a full-stack AI-powered assistant designed to provide intelligent conversations, image generation, image understanding, and document-based question answering through a modern and responsive web interface.

The application combines modern web technologies with Generative AI to deliver an interactive experience with secure authentication and persistent conversation history.

## ✨ Key Features

- **AI Chatbot:** Generate intelligent and context-aware responses using Generative AI.
- **Image Generation:** Create images from user-provided text prompts.
- **Image Understanding:** Upload images and ask questions about their visual content.
- **PDF Analysis:** Upload PDF documents and interact with their content.
- **RAG Integration:** Uses Retrieval-Augmented Generation (RAG) to provide context-aware answers from uploaded documents.
- **User Authentication:** Secure registration and login using JWT authentication.
- **Chat History:** Store and retrieve previous conversations using MongoDB.
- **Rate Limiting:** API request management to help protect backend services.
- **Responsive UI:** Interactive interface designed for desktop and mobile devices.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Python, FastAPI |
| Database | MongoDB Atlas |
| AI Integration | Google Gemini API, Groq API |
| Authentication | JWT |
| AI Architecture | RAG, LLM Integration |
| API Server | Uvicorn |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

## 🏗️ Project Architecture

```text
                 USER
                   |
                   ▼
          React.js Frontend
              (Vercel)
                   |
                   ▼
            FastAPI Backend
               (Render)
                   |
         ┌─────────┼──────────┐
         ▼         ▼          ▼
      Gemini     Groq      MongoDB
       API       API        Atlas
         |         |          |
         ▼         ▼          ▼
      AI Chat   AI Tasks   User Data
                         Chat History
```

## 📂 Project Structure

```text
Nexus-AI/
│
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   ├── routers/
│   ├── services/
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── App.jsx
│   │   └── ...
│   ├── package.json
│   └── .env
│
├── .gitignore
└── README.md
```

*The structure above is a simplified overview; adjust folder names to match your actual repository.*

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/Nexus-AI.git
cd Nexus-AI
```

### 2. Backend Setup

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your backend `.env` file with the required API keys, database connection string, and JWT secret.

Start the backend:

```bash
uvicorn main:app --reload
```

Backend URL:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Configure the backend API URL in your frontend environment file.

Start the frontend:

```bash
npm run dev
```

## 🌐 Live Deployment

- **Frontend:** https://nexus-ai-nu-ivory.vercel.app
- **Backend:** https://nexus-ai-jfaj.onrender.com
- **Backend Health Check:** https://nexus-ai-jfaj.onrender.com/health

## 🔐 Environment Variables

Configure the required environment variables in your local `.env` files and hosting platforms.

Examples of
