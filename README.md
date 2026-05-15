# MedAssist RAG Bot 🩺

A Retrieval-Augmented Generation (RAG) system built to parse and query medical guidelines and literature. 

## Why I Built This
Finding specific contraindications or dosage guidelines in dense 100-page PDF documents is tedious. I built this tool to index medical documents into ChromaDB and use an LLM to accurately fetch and summarize clinical answers with citations. 

*Note: This is an experimental AI tool. Always consult a licensed medical professional.*

## Tech Stack
- **Framework**: FastAPI
- **LLM/Embeddings**: Google Gemini 2.0 Flash / Google Embeddings
- **Vector Store**: ChromaDB (chose this over FAISS for persistent local storage on disk without a separate server)

## Getting Started
1. `pip install -r requirements.txt`
2. Copy `.env.example` to `.env` and add your API keys.
3. Run `uvicorn src.app:app --reload`
