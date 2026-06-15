import os
import io
from typing import Dict, List

from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from groq import Groq
import fitz  # PyMuPDF
from docx import Document

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

app = FastAPI()

# Allow requests from the Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory store keyed by session_id
sessions: Dict[str, dict] = {}


# ── Helpers ──────────────────────────────────────────────────────────────────

def extract_text_from_pdf(data: bytes) -> str:
    doc = fitz.open(stream=data, filetype="pdf")
    return "\n".join(page.get_text() for page in doc)


def extract_text_from_docx(data: bytes) -> str:
    doc = Document(io.BytesIO(data))
    return "\n".join(p.text for p in doc.paragraphs)


def extract_text(filename: str, data: bytes) -> str:
    if filename.lower().endswith(".pdf"):
        return extract_text_from_pdf(data)
    elif filename.lower().endswith(".docx"):
        return extract_text_from_docx(data)
    else:
        return data.decode("utf-8", errors="ignore")


def build_system_prompt(resume: str, jds: List[str]) -> str:
    jd_sections = "\n\n".join(
        f"--- Job Description {i+1} ---\n{jd}" for i, jd in enumerate(jds)
    )
    return f"""You are an expert career coach and recruiter with deep knowledge of talent acquisition, resume optimisation, and interview preparation.

You have been given the candidate's resume and one or more job descriptions. Use them as the basis for all your answers.

=== CANDIDATE RESUME ===
{resume}

=== JOB DESCRIPTIONS ===
{jd_sections}

When answering:
- Be specific and reference actual content from the resume and JDs.
- When asked about skill gaps, list concrete missing skills with brief explanations.
- When asked for a fit score, give a percentage and justify it.
- When asked for interview prep, provide likely questions and suggested answers based on the candidate's background.
- Keep responses clear, concise, and actionable.
"""


# ── Routes ───────────────────────────────────────────────────────────────────

@app.post("/upload")
async def upload(
    resume: UploadFile = File(...),
    jds: List[UploadFile] = File(...),
    session_id: str = Form(...),
):
    resume_bytes = await resume.read()
    resume_text = extract_text(resume.filename, resume_bytes)

    jd_texts = []
    for jd_file in jds:
        jd_bytes = await jd_file.read()
        jd_texts.append(extract_text(jd_file.filename, jd_bytes))

    sessions[session_id] = {
        "resume": resume_text,
        "jds": jd_texts,
        "history": [],
    }

    return {"status": "ok", "jd_count": len(jd_texts)}


class ChatRequest(BaseModel):
    session_id: str
    message: str


@app.post("/chat")
async def chat(req: ChatRequest):
    session = sessions.get(req.session_id)
    if not session:
        return {"reply": "Session not found. Please upload your files first."}

    system_prompt = build_system_prompt(session["resume"], session["jds"])

    # Append the new user message to history
    session["history"].append({"role": "user", "content": req.message})

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[{"role": "system", "content": system_prompt}] + session["history"],
        max_tokens=1024,
        temperature=0.7,
    )

    reply = response.choices[0].message.content

    # Save assistant reply to history
    session["history"].append({"role": "assistant", "content": reply})

    return {"reply": reply}


@app.get("/health")
async def health():
    return {"status": "ok"}
