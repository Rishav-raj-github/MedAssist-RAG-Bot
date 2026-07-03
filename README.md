# 🩺 MedAssist RAG Bot: Citation-Backed Clinical Query Engine

[![Python Version](https://img.shields.io/badge/Python-3.9%2B-blue.svg?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/Framework-FastAPI-009688.svg?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Vector Db](https://img.shields.io/badge/Vector_DB-ChromaDB-blue.svg?style=for-the-badge&logo=databricks&logoColor=white)](https://github.com/chroma-core/chroma)
[![Engine](https://img.shields.io/badge/RAG_Engine-Gemini_2.0-red.svg?style=for-the-badge&logo=google&logoColor=white)](https://deepmind.google/technologies/gemini/)

An elite, high-performance **Retrieval-Augmented Generation (RAG)** platform designed to parse, index, and query dense medical literature, clinical guidelines, and treatment protocols. By utilizing **FastAPI**, **ChromaDB**, and **Google Gemini 2.0 Flash**, this engine translates unstructured clinical texts into highly structured, context-aware summaries complete with strict source citations.

---

> [!WARNING]
> **Clinical Disclaimer**: MedAssist RAG Bot is an experimental artificial intelligence tooling platform designed for educational and operational research. It is **not** a licensed medical diagnostic device. Always consult a board-certified medical professional for clinical guidance, drug contraindications, or emergency medical concerns.

---

## 🔬 The Clinical Problem

Locating specific drug contraindications, pediatric dosage limits, or treatment sequences in a 200-page clinical guideline PDF is time-consuming and prone to human oversight. Traditional keyword searches fail when phrases differ semantically.

**MedAssist RAG Bot** eliminates this operational drag:
1. It ingests clinical documents, segmenting them into overlapping semantic chunks.
2. Chunks are converted to high-dimensional embeddings and cached inside a persistent local **ChromaDB** index.
3. Upon receiving a query, it pulls the most relevant document chunks and prompts the Gemini LLM to synthesize an answer **strictly restricted** to the retrieved context, eliminating hallucinations and appending precise footnotes.

```mermaid
graph TD
    PDF[Raw PDF / Medical Text] -->|1. Parse & Segment| Chunks[Overlapping Text Chunks]
    Chunks -->|2. Generate Embeddings| Embedder[Google Embedding Engine]
    Embedder -->|3. Upsert Vectors| ChromaDB[(ChromaDB Vector Store)]
    
    UserQuery([User Clinical Query]) -->|4. Route HTTP POST| API[FastAPI Web Endpoint]
    API -->|5. Vector Search Lookup| ChromaDB
    ChromaDB -->|6. Retrieve Context Chunks| ContextEngine[Context Compiler]
    
    ContextEngine -->|7. Formatted Context & Query| Gemini[Google Gemini 2.0 Flash]
    Gemini -->|8. Generate Citation-Backed Summary| Response[Sanitized JSON Response]
    Response --> UserOutput([User UI Viewport])
```

---

## ✨ Features & Architecture

*   **Asynchronous FastAPI Ingress**: Highly scalable backend architecture built with asynchronous endpoints (`async/await`) for document uploading, indexing status checking, and querying.
*   **ChromaDB Vector Isolation**: Local on-disk persistent vector database requiring zero external cloud dependencies, protecting data privacy.
*   **Zero-Hallucination Context Synthesis**: Highly structured system prompts enforce strict reliance on retrieved context blocks. If the context does not contain the answer, the agent gracefully states its limitation.
*   **Auto-Generated Footnote Citations**: Returns responses accompanied by specific document IDs, section headers, and page numbers to allow immediate manual auditing by clinical staff.

---

## 📂 Repository Packaging

```
MedAssist-RAG-Bot/
├── README.md                 # Technical system manual (this file)
├── .env.example              # Template for API credentials and local hosts
├── .gitignore                # OS and local dependency exclusion rules
├── requirements.txt          # Python dependency locking file
└── src/
    ├── __init__.py           # Package initializer
    ├── app.py                # FastAPI web server and route definitions
    ├── database.py           # ChromaDB database setup and connection pool
    ├── embedder.py           # Google Embeddings API client
    └── prompts.py            # Strict clinical reasoning prompts
```

---

## ⚙️ Quick Start Installation

Follow these steps to launch the FastAPI backend server locally on your system:

### 1. Clone & Enter Directory
Clone the repository to your local path:
```bash
git clone https://github.com/Rishav-raj-github/MedAssist-RAG-Bot.git
cd MedAssist-RAG-Bot
```

### 2. Configure Credentials
Duplicate the `.env.example` template:
```bash
cp .env.example .env
```
Open `.env` and fill in the required keys:
```env
# Google Gemini API Key for embedding and generation tasks
GOOGLE_API_KEY=your_gemini_api_key_here
PORT=8000
HOST=127.0.0.1
```

### 3. Install Technical Dependencies
Initialize a clean Python virtual environment and run the package installer:
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Install locked dependencies
pip install -r requirements.txt
```

### 4. Boot the FastAPI Server
Launch the Uvicorn web server:
```bash
uvicorn src.app:app --reload --host 127.0.0.1 --port 8000
```
Upon a successful boot, the console will output:
```
INFO:     Started server process [1284]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
```

---

## 🌐 API Interaction & Swagger Viewport

With the server running, you can access the interactive Swagger UI directly:
*   **Swagger API Docs**: Open **[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)** to test endpoints.

### Sample API Request

#### 1. Ingest a document chunk:
```bash
curl -X POST "http://127.0.0.1:8000/api/upload" \
     -H "Content-Type: application/json" \
     -d '{"text": "Aspirin is contraindicated in pediatric patients with viral symptoms due to the risk of Reye syndrome.", "source": "CDC Pediatric Guidelines 2024"}'
```

#### 2. Query the clinical index:
```bash
curl -X POST "http://127.0.0.1:8000/api/query" \
     -H "Content-Type: application/json" \
     -d '{"query": "Is aspirin safe for children with flu symptoms?"}'
```

**Expected JSON Response:**
```json
{
  "query": "Is aspirin safe for children with flu symptoms?",
  "answer": "No, Aspirin is contraindicated in pediatric patients showing viral symptoms (such as flu) due to a direct correlation with the risk of Reye syndrome [1].",
  "citations": [
    {
      "index": 1,
      "source": "CDC Pediatric Guidelines 2024"
    }
  ]
}
```
