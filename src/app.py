from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from .rag_pipeline import MedicalRAG

app = FastAPI(title="MedAssist API")
# Lazy load RAG to speed up app startup
rag_system = None 

class QueryRequest(BaseModel):
    question: str

@app.on_event("startup")
async def startup_event():
    global rag_system
    rag_system = MedicalRAG()

@app.post("/ask")
async def ask_question(req: QueryRequest):
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty")
    
    result = rag_system.ask(req.question)
    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])
    
    return result
