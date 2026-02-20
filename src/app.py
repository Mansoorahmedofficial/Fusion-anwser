from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import shutil
import os
from pathlib import Path
import uuid
import pandas as pd
from datetime import datetime
import logging
from sentence_transformers import SentenceTransformer
import numpy as np
import chromadb
from chromadb.config import Settings
from langchain_community.document_loaders import PyPDFLoader, CSVLoader, TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_ollama import OllamaLLM
from fastapi.middleware.cors import CORSMiddleware


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(title="RAG API",
              description="Upload documents and query them using RAG")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
        "http://localhost:5174",
        "http://127.0.0.1:5174"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Create upload directory
UPLOAD_DIR = Path("../data/uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

# Pydantic models


class QueryRequest(BaseModel):
    query: str
    top_k: Optional[int] = 5
    min_score: Optional[float] = 0.2
    return_context: Optional[bool] = False


class QueryResponse(BaseModel):
    answer: str
    sources: List[Dict[str, Any]]
    confidence: float
    context: Optional[str] = None


class UploadResponse(BaseModel):
    message: str
    file_id: str
    filename: str
    chunks_created: int
    status: str

# Your existing classes with slight modifications


class EmbeddingManager:
    def __init__(self, model_name: str = "all-MiniLM-L6-v2"):
        self.model_name = model_name
        self.model = None
        self._load_model()

    def _load_model(self):
        try:
            logger.info(f"Loading embedding model: {self.model_name}")
            self.model = SentenceTransformer(self.model_name)
            logger.info(
                f"Model loaded successfully. Embedding dimensions: {self.model.get_sentence_embedding_dimension()}")
        except Exception as e:
            logger.error(f"Error loading model {self.model_name}: {e}")
            raise

    def generate_embedding(self, texts: List[str]) -> np.ndarray:
        if not self.model:
            raise ValueError("Model not loaded")
        logger.info(f"Generating embeddings for {len(texts)} texts...")
        embeddings = self.model.encode(texts, show_progress_bar=True)
        return embeddings


class VectorStore:
    def __init__(self, collection_name: str = "documents", persist_directory: str = "../data/vector_store"):
        self.collection_name = collection_name
        self.persist_directory = persist_directory
        self.client = None
        self.collection = None
        self._initialize_store()

    def _initialize_store(self):
        try:
            os.makedirs(self.persist_directory, exist_ok=True)
            self.client = chromadb.PersistentClient(
                path=self.persist_directory)
            self.collection = self.client.get_or_create_collection(
                name=self.collection_name,
                metadata={"description": "Document embeddings for RAG"}
            )
            logger.info(
                f"Vector store initialized. Collection: {self.collection_name}")
            logger.info(f"Current document count: {self.collection.count()}")
        except Exception as e:
            logger.error(f"Error initializing vector store: {e}")
            raise

    def add_documents(self, documents: List[Any], embeddings: np.ndarray, file_info: Dict = None):
        if len(documents) != len(embeddings):
            raise ValueError(
                "Number of documents must match number of embeddings")

        logger.info(f"Adding {len(documents)} documents to vector store")

        ids = []
        metadatas = []
        document_texts = []
        embeddings_list = []

        for i, (doc, embedding) in enumerate(zip(documents, embeddings)):
            doc_id = f"doc_{uuid.uuid4().hex[:8]}_{i}"
            ids.append(doc_id)

            # Prepare metadata
            metadata = dict(doc.metadata) if hasattr(doc, 'metadata') else {}
            if file_info:
                metadata.update(file_info)
            metadata['doc_index'] = i
            metadata['content_length'] = len(
                doc.page_content if hasattr(doc, 'page_content') else doc)
            metadata['upload_timestamp'] = datetime.now().isoformat()
            metadatas.append(metadata)

            # Get document text
            text = doc.page_content if hasattr(
                doc, 'page_content') else str(doc)
            document_texts.append(text)

            # Convert embedding to list
            embeddings_list.append(embedding.tolist())

        try:
            self.collection.add(
                ids=ids,
                embeddings=embeddings_list,
                metadatas=metadatas,
                documents=document_texts
            )
            logger.info(f"Successfully added {len(documents)} documents")
            logger.info(
                f"Total documents in collection: {self.collection.count()}")
            return len(documents)
        except Exception as e:
            logger.error(f"Error adding documents: {e}")
            raise

    def retrieve(self, query: str, top_k: int = 5, score_threshold: float = 0.2):
        """Retrieve similar documents for a query"""
        try:
            # Generate query embedding
            query_embedding = embedding_manager.generate_embedding([query])[0]

            # Query the collection
            results = self.collection.query(
                query_embeddings=[query_embedding.tolist()],
                # Get more for filtering
                n_results=min(top_k * 2, self.collection.count()),
                include=["documents", "metadatas", "distances"]
            )

            if not results['ids'][0]:
                return []

            # Process results
            documents = []
            for i in range(len(results['ids'][0])):
                # Convert distance to similarity score (assuming L2 distance)
                # You might need to adjust this based on your distance metric
                similarity_score = 1.0 / (1.0 + results['distances'][0][i])

                if similarity_score >= score_threshold:
                    documents.append({
                        'id': results['ids'][0][i],
                        'content': results['documents'][0][i],
                        'metadata': results['metadatas'][0][i],
                        'similarity_score': similarity_score
                    })

                    if len(documents) >= top_k:
                        break

            return documents[:top_k]

        except Exception as e:
            logger.error(f"Error retrieving documents: {e}")
            return []


class DocumentProcessor:
    def __init__(self, chunk_size: int = 1000, chunk_overlap: int = 200):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            length_function=len,
            separators=["\n\n", "\n", " ", ""]
        )

    def process_pdf(self, file_path: Path) -> List[Any]:
        """Process PDF file"""
        try:
            loader = PyPDFLoader(str(file_path))
            documents = loader.load()
            for doc in documents:
                doc.metadata['file_type'] = 'pdf'
                doc.metadata['source_file'] = file_path.name
            return documents
        except Exception as e:
            logger.error(f"Error processing PDF {file_path}: {e}")
            raise

    def process_csv(self, file_path: Path) -> List[Any]:
        """Process CSV file"""
        try:
            # Using langchain CSVLoader
            loader = CSVLoader(str(file_path))
            documents = loader.load()
            for doc in documents:
                doc.metadata['file_type'] = 'csv'
                doc.metadata['source_file'] = file_path.name
            return documents
        except Exception as e:
            logger.error(f"Error processing CSV {file_path}: {e}")
            raise

    def process_text(self, file_path: Path) -> List[Any]:
        """Process text file"""
        try:
            loader = TextLoader(str(file_path))
            documents = loader.load()
            for doc in documents:
                doc.metadata['file_type'] = 'txt'
                doc.metadata['source_file'] = file_path.name
            return documents
        except Exception as e:
            logger.error(f"Error processing text file {file_path}: {e}")
            raise

    def split_documents(self, documents: List[Any]) -> List[Any]:
        """Split documents into chunks"""
        chunks = self.text_splitter.split_documents(documents)
        logger.info(
            f"Split {len(documents)} documents into {len(chunks)} chunks")
        return chunks

    def process_file(self, file_path: Path) -> List[Any]:
        """Process file based on extension"""
        extension = file_path.suffix.lower()

        if extension == '.pdf':
            documents = self.process_pdf(file_path)
        elif extension == '.csv':
            documents = self.process_csv(file_path)
        elif extension == '.txt':
            documents = self.process_text(file_path)
        else:
            raise ValueError(f"Unsupported file type: {extension}")

        # Split documents into chunks
        chunks = self.split_documents(documents)
        return chunks


# Initialize global components
embedding_manager = EmbeddingManager()
vector_store = VectorStore()
document_processor = DocumentProcessor()
model = OllamaLLM(model='llama3.2')

# Background task for processing files


async def process_uploaded_file(file_path: Path, file_id: str):
    """Process uploaded file in background"""
    try:
        logger.info(f"Processing file: {file_path}")

        # Process the file
        chunks = document_processor.process_file(file_path)

        if not chunks:
            logger.warning(f"No content extracted from {file_path}")
            return

        # Generate embeddings
        texts = [chunk.page_content for chunk in chunks]
        embeddings = embedding_manager.generate_embedding(texts)

        # Add to vector store
        file_info = {
            'file_id': file_id,
            'original_filename': file_path.name,
            'file_type': file_path.suffix.lower()
        }
        vector_store.add_documents(chunks, embeddings, file_info)

        logger.info(f"Successfully processed {file_path}")

    except Exception as e:
        logger.error(f"Error processing file {file_path}: {e}")
        raise

# API Endpoints


@app.post("/upload", response_model=UploadResponse)
async def upload_file(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    """
    Upload a file (PDF, CSV, TXT) for processing
    """
    try:
        # Validate file type
        allowed_extensions = {'.pdf', '.csv', '.txt'}
        file_extension = Path(file.filename).suffix.lower()

        if file_extension not in allowed_extensions:
            raise HTTPException(
                status_code=400,
                detail=f"File type not allowed. Allowed types: {allowed_extensions}"
            )

        # Generate unique file ID and save file
        file_id = str(uuid.uuid4())
        file_path = UPLOAD_DIR / f"{file_id}_{file.filename}"

        # Save file
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Process file in background
        background_tasks.add_task(process_uploaded_file, file_path, file_id)

        return UploadResponse(
            message="File uploaded successfully and queued for processing",
            file_id=file_id,
            filename=file.filename,
            chunks_created=0,
            status="processing"
        )

    except Exception as e:
        logger.error(f"Error uploading file: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/query", response_model=QueryResponse)
async def query_documents(request: QueryRequest):
    """
    Query the documents using RAG
    """
    try:
        # Retrieve relevant documents
        results = vector_store.retrieve(
            request.query,
            top_k=request.top_k,
            score_threshold=request.min_score
        )

        if not results:
            return QueryResponse(
                answer="No relevant context found.",
                sources=[],
                confidence=0.0,
                context="" if request.return_context else None
            )

        # Prepare context and sources
        context = "\n\n".join([doc['content'] for doc in results])
        sources = [{
            'source': doc['metadata'].get('source_file', 'unknown'),
            'file_type': doc['metadata'].get('file_type', 'unknown'),
            'file_id': doc['metadata'].get('file_id', 'unknown'),
            'page': doc['metadata'].get('page', 'unknown'),
            'score': doc['similarity_score'],
            'preview': doc['content'][:300] + '...'
        } for doc in results]

        confidence = max([doc['similarity_score'] for doc in results])

        # Generate answer using LLM
        prompt = f"""Use the following context to answer the question concisely. If the answer cannot be found in the context, say "I cannot find this information in the provided documents."

Context:
{context}

Question: {request.query}

Answer:"""

        response = model.invoke(prompt)
        answer_text = response if isinstance(
            response, str) else response.content

        return QueryResponse(
            answer=answer_text,
            sources=sources,
            confidence=confidence,
            context=context if request.return_context else None
        )

    except Exception as e:
        logger.error(f"Error processing query: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/documents/count")
async def get_document_count():
    """
    Get the total number of documents in the vector store
    """
    try:
        count = vector_store.collection.count()
        return {"total_documents": count}
    except Exception as e:
        logger.error(f"Error getting document count: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/documents/clear")
async def clear_documents():
    """
    Clear all documents from the vector store
    """
    try:
        # Delete and recreate collection
        vector_store.client.delete_collection(vector_store.collection_name)
        vector_store._initialize_store()

        # Clear uploads directory
        for file in UPLOAD_DIR.glob("*"):
            if file.is_file():
                file.unlink()

        return {"message": "All documents cleared successfully"}
    except Exception as e:
        logger.error(f"Error clearing documents: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/health")
async def health_check():
    """
    Health check endpoint
    """
    return {
        "status": "healthy",
        "vector_store_documents": vector_store.collection.count(),
        "model_loaded": model is not None
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
