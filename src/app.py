import os
import io
import logging
from fastapi import FastAPI, HTTPException, File, UploadFile, Form
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from pypdf import PdfReader
from .rag_pipeline import MedicalRAG

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="MedAssist API - Citation-Backed Clinical Query Engine")

# Setup database and storage paths
STATIC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
os.makedirs(STATIC_DIR, exist_ok=True)

# Lazy load RAG to speed up app startup
rag_system = None 

class QueryRequest(BaseModel):
    query: str

@app.on_event("startup")
async def startup_event():
    global rag_system
    rag_system = MedicalRAG()

@app.post("/api/upload")
async def upload_file(
    file: UploadFile = File(None),
    text_content: str = Form(None),
    filename: str = Form(None)
):
    global rag_system
    if rag_system is None:
        rag_system = MedicalRAG()
        
    extracted_text = ""
    source_name = ""
    
    if file:
        source_name = file.filename
        content = await file.read()
        if file.filename.lower().endswith(".pdf"):
            try:
                pdf = PdfReader(io.BytesIO(content))
                text_list = []
                for page in pdf.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text_list.append(page_text)
                extracted_text = "\n".join(text_list)
                logger.info(f"Extracted {len(extracted_text)} characters from PDF: {source_name}")
            except Exception as e:
                raise HTTPException(status_code=400, detail=f"Failed to parse PDF file: {str(e)}")
        else:
            try:
                extracted_text = content.decode("utf-8")
            except Exception as e:
                raise HTTPException(status_code=400, detail=f"Failed to parse text file: {str(e)}")
    elif text_content:
        extracted_text = text_content
        source_name = filename or "manually_entered_text.txt"
    else:
        raise HTTPException(status_code=400, detail="No file or text content provided")
        
    if not extracted_text.strip():
        raise HTTPException(status_code=400, detail="Document content is empty")
        
    res = rag_system.ingest_document(extracted_text, source_name)
    if not res.get("success"):
        raise HTTPException(status_code=500, detail=res.get("error", "Ingestion failed"))
        
    return res

@app.post("/api/query")
async def query_index(req: QueryRequest):
    global rag_system
    if rag_system is None:
        rag_system = MedicalRAG()
        
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")
        
    result = rag_system.ask(req.query)
    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])
        
    return result

@app.get("/api/sources")
async def get_sources():
    global rag_system
    if rag_system is None:
        rag_system = MedicalRAG()
    return {"sources": rag_system.list_sources()}

# Serve static files for frontend dashboard
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

@app.get("/")
async def serve_index():
    index_path = os.path.join(STATIC_DIR, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    return {"message": "MedAssist RAG API is online. Frontend files are being prepared."}

