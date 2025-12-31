# 📘 Lecture Reviewer 

> **Turn lecture slides into exam-focused study guides instantly.**

Lecture Reviewer is a full-stack AI application that processes uploaded lecture materials (PDF, DOCX, PPTX) and uses Large Language Models (Google Gemini) to generate structured exam reviewers, definitions, and practice questions.

![Project Status](https://img.shields.io/badge/Status-Beta-blue)
![Tech Stack](https://img.shields.io/badge/Stack-Next.js_FastAPI_Supabase-green)

---

##  Architecture

The project follows a **Monorepo** structure with a clean separation of concerns between the Next.js frontend and the Python backend.

###  Frontend (`/frontend`)
*   **Framework:** Next.js 14 (App Router)
*   **Styling:** TailwindCSS + Tailwind Typography
*   **Deployment:** Vercel

###  Backend (`/backend`)
*   **Framework:** FastAPI (Python 3.11)
*   **AI Engine:** Google Gemini 1.5 Flash (via `google-generativeai`)
*   **Database:** Supabase (PostgreSQL) for rate limiting
*   **File Processing:** `pypdf`, `python-docx`, `python-pptx` (In-memory processing, no disk storage)
*   **Deployment:** Render.com

---

##  Features

*   **Multi-Format Support:** extraction from PDF, PowerPoint, and Word documents.
*   **AI-Powered Analysis:** Generates "Key Concepts", "Definitions", and "Likely Exam Questions".
*   **Cost-Free Architecture:** Designed to run entirely on free-tier infrastructure (Render + Vercel + Supabase).
*   **Security & Guardrails:**
    *   Strict Rate Limiting (1 upload/day per IP).
    *   In-memory file processing (Zero data retention).
    *   Hard limits on file size (10MB) and processing length.

---

## 🛠️ Local Development Setup

### Prerequisites
*   Node.js 18+
*   Python 3.10+
*   Google Gemini API Key
*   Supabase Project Credentials

### 1. Clone the Repository
```bash
git clone https://github.com/YOUR_USERNAME/lecture-reviewer.git
cd lecture-reviewer
```

### 2. Backend Setup
```bash
cd backend
# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
touch .env
```
**Add the following to `backend/.env`:**
```ini
GOOGLE_API_KEY="your_gemini_key"
SUPABASE_URL="your_supabase_url"
SUPABASE_KEY="your_supabase_anon_key"
```

**Run the Backend:**
```bash
uvicorn main:app --reload --port 8000
```

### 3. Frontend Setup
Open a new terminal window.
```bash
cd frontend
npm install

# Create local env file
touch .env.local
```
**Add the following to `frontend/.env.local`:**
```ini
NEXT_PUBLIC_API_URL="http://localhost:8000"
```

**Run the Frontend:**
```bash
npm run dev
```

Visit `http://localhost:3000` to see the app running.

---

##  Deployment Guide

### Backend (Render.com)
1.  Create a **Web Service**.
2.  Set Root Directory: `backend`.
3.  Build Command: `pip install -r requirements.txt`.
4.  Start Command: `uvicorn main:app --host 0.0.0.0 --port 10000`.
5.  Add Environment Variables from your local `.env`.

### Frontend (Vercel)
1.  Import repository.
2.  Set Root Directory: `frontend`.
3.  Add Environment Variable: `NEXT_PUBLIC_API_URL` (Set to your Render backend URL).

---

## 🛡️ Security Note

This project uses a "Bouncer" pattern for rate limiting. User IP addresses are hashed/stored in Supabase `usage_logs` solely to enforce the daily quota. No uploaded files are saved to disk; they are processed in RAM and discarded immediately after AI generation.

---

