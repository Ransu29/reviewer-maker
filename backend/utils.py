import io
import re
import pypdf
from docx import Document
from pptx import Presentation
from fastapi import HTTPException

# Hard Limits for Phase 0
MAX_PAGES = 10
MAX_CHARS = 10000

def clean_text(text: str) -> str:
    """Removes excessive whitespace and normalizes text."""
    # Replace multiple spaces/newlines with a single space
    return " ".join(text.split())

def process_file(file_bytes: bytes, filename: str) -> tuple[str, bool]:
    """
    Parses file bytes.
    Returns: (cleaned_text, is_truncated)
    """
    text = ""
    extension = filename.split('.')[-1].lower()
    
    try:
        # 1. PDF Processing
        if extension == 'pdf':
            reader = pypdf.PdfReader(io.BytesIO(file_bytes))
            # Limit pages read to save resources
            pages_to_read = min(len(reader.pages), MAX_PAGES)
            for i in range(pages_to_read):
                page_text = reader.pages[i].extract_text()
                if page_text:
                    text += page_text + "\n"
        
        # 2. DOCX Processing
        elif extension == 'docx':
            doc = Document(io.BytesIO(file_bytes))
            for para in doc.paragraphs:
                text += para.text + "\n"
                
        # 3. PPTX Processing
        elif extension == 'pptx':
            prs = Presentation(io.BytesIO(file_bytes))
            slides_to_read = min(len(prs.slides), MAX_PAGES)
            for i in range(slides_to_read):
                slide = prs.slides[i]
                for shape in slide.shapes:
                    if hasattr(shape, "text"):
                        text += shape.text + "\n"
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format. Use PDF, DOCX, or PPTX.")

    except Exception as e:
        print(f"Error parsing file: {e}")
        raise HTTPException(status_code=400, detail="Could not read file. It might be corrupted or password protected.")

    # 4. Cleaning and Limits
    cleaned_text = clean_text(text)
    
    if len(cleaned_text) < 50:
        raise HTTPException(status_code=400, detail="File content too short or unreadable (scanned PDF?).")

    is_truncated = False
    if len(cleaned_text) > MAX_CHARS:
        cleaned_text = cleaned_text[:MAX_CHARS]
        is_truncated = True

    return cleaned_text, is_truncated