import os
import logging
from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from langchain_community.vectorstores import Chroma
from langchain.chains import create_retrieval_chain
from langchain.chains.combine_documents import create_stuff_documents_chain
from langchain_core.prompts import ChatPromptTemplate
from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)

class MedicalRAG:
    def __init__(self, db_path="./chroma_db"):
        logger.info("Initializing Medical RAG System...")
        
        # We use Gemini flash as it's significantly faster for document QA
        self.llm = ChatGoogleGenerativeAI(model="gemini-2.5-flash", temperature=0.1)
        self.embeddings = GoogleGenerativeAIEmbeddings(model="models/embedding-001")
        self.db_path = db_path
        
        # Load existing DB if available, else it will be created later
        self.vectorstore = Chroma(persist_directory=self.db_path, embedding_function=self.embeddings)
        self.retriever = self.vectorstore.as_retriever(search_kwargs={"k": 4})
        
        self._build_chain()

    def _build_chain(self):
        # Strict prompt to prevent clinical hallucinations
        system_prompt = (
            "You are a clinical decision support assistant. Answer the user's question "
            "based ONLY on the provided medical context. If the context does not contain "
            "the answer, state 'I cannot answer this based on the provided documents.' "
            "Do not guess. Always mention the source if possible.\n\n"
            "Context:\n{context}"
        )
        prompt = ChatPromptTemplate.from_messages([("system", system_prompt), ("human", "{input}")])
        doc_chain = create_stuff_documents_chain(self.llm, prompt)
        self.qa_chain = create_retrieval_chain(self.retriever, doc_chain)

    def ask(self, question: str) -> dict:
        try:
            res = self.qa_chain.invoke({"input": question})
            return {"answer": res["answer"], "sources": [doc.metadata for doc in res.get("context", [])]}
        except Exception as e:
            logger.error(f"Error during RAG inference: {e}")
            return {"error": "Failed to process query."}
