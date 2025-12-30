import os
from datetime import datetime, timezone
from fastapi import FastAPI, UploadFile, HTTPException, Request # Added Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from google import genai
from supabase import create_client, Client 

from utils import process_file

load_dotenv()

# --- CONFIGURATION ---
api_key = os.getenv("GOOGLE_API_KEY")
supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_KEY")

# Initialize Clients
client = genai.Client(api_key=api_key)


supabase: Client = create_client(supabase_url, supabase_key)

app = FastAPI(title="Lecture Reviewer API")

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Response Schema
class ReviewerResponse(BaseModel):
    filename: str
    markdown_content: str
    truncated: bool

# RATE LIMIT CHECK 
def check_rate_limit(ip_address: str):
    """
    Checks if this IP has uploaded a file today.
    Raises 429 if limit exceeded.
    """
    # Get start of today (UTC)
    today_start = datetime.now(timezone.utc).strftime("%Y-%m-%d 00:00:00")
    
    # Query Supabase: Count rows for this IP since today_start
    response = supabase.table("usage_logs") \
        .select("*", count="exact") \
        .eq("ip_address", ip_address) \
        .gte("created_at", today_start) \
        .execute()
    
    # Allow MAX 1 per day (Change to 5 or 10 for testing)
    DAILY_LIMIT = 1 
    
    if response.count >= DAILY_LIMIT:
        raise HTTPException(
            status_code=429, 
            detail=f"Daily limit reached. You get {DAILY_LIMIT} free upload per day."
        )

def log_usage(ip_address: str, filename: str):
    """
    Records the successful generation in the DB.
    """
    supabase.table("usage_logs").insert({
        "ip_address": ip_address,
        "filename": filename
    }).execute()

# AI FUNCTION
def call_gemini(text_content: str) -> str:
    """
    Sends the text to Gemini with strict formatting rules.
    """
    prompt = f"""
    You are a genius who understands everything at deep a level. 
    I will provide you with lecture notes. 
    Your goal is to convert them into a concise, comprehensible, exam-focused study sheet that will enforce understanding.
    
    RULES:
    1. Output STRICTLY in Markdown.
    2. Do not use conversational fillers ("Here is your review"). Just the content.
    3. Use these EXACT section headers:
       # Topic Overview
       # Key Concepts
       # Definitions
       # Important Details
       # Likely Exam Questions
       # Quick Summary
    4. For Key Concepts:Each concept should be a single bullet point, followed by a very brief (1-2 sentences MAX) explanation. Avoid definitions here if they are covered in the Definitions section.
    5. For Definitions:Provide clear, concise, single-sentence definitions for important terms.
    6. For Important Details: Use short bullet points (max 1 sentence each) for facts, examples, or specific rules.
    7. For Likely Exam Questions: Provide direct questions (e.g., What is X?). If possible, include very short answers (1-2 words/phrases) in parentheses after the question for quick recall.
    8. Be concise across all sections. Prioritize essential information.
    9. You can use analogies for teaching the concepts if it is necessary.
    
    LECTURE CONTENT:
    {text_content}
    """

    
    try:
        # NEW CALL SIGNATURE
        response = client.models.generate_content(
            model='gemini-2.5-flash', # Try the explicit version
            contents=prompt
        )
        return response.text
    except Exception as e:
        print(f"Gemini Error: {e}")
        # Detailed error logging for debugging
        raise HTTPException(status_code=502, detail=f"AI Provider Error: {str(e)}")


# ==============================================================================
#  ENDPOINTS
# ==============================================================================

@app.get("/")
def health_check():
    return {"status": "online", "provider": "google-genai-sdk-v1"}

# --- UPDATED ENDPOINT ---
@app.post("/generate-reviewer", response_model=ReviewerResponse)
async def generate_reviewer(file: UploadFile, request: Request):
    # 1. IDENTIFY USER (Get IP)
    # When deployed, use 'x-forwarded-for' header. Localhost is usually 127.0.0.1
    client_ip = request.client.host
    if "x-forwarded-for" in request.headers:
        client_ip = request.headers["x-forwarded-for"]

    print(f"Incoming Request from: {client_ip}")

    # 2. CHECK BOUNCER
    check_rate_limit(client_ip)

    # 3. PROCESS FILE
    content = await file.read()
    cleaned_text, truncated = process_file(content, file.filename)
    
    # 4. CALL AI
    ai_output = call_gemini(cleaned_text)
    
    # 5. LOG SUCCESS (Only log if AI actually worked)
    log_usage(client_ip, file.filename)
    
    return ReviewerResponse(
        filename=file.filename,
        markdown_content=ai_output,
        truncated=truncated
    )