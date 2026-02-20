# 📄 PDF RAG Application (FastAPI + React + ChromaDB + Ollama)

A full-stack **Retrieval Augmented Generation (RAG)** application that allows you to upload documents and ask questions about them using an LLM.

This project combines:

* ⚡ **FastAPI** — Backend API
* 🧠 **Ollama LLM** — Local language model inference
* 🔎 **ChromaDB** — Vector database
* ⚛️ **React + Vite + TypeScript** — Frontend interface
* 🎨 **TailwindCSS** — UI styling
* 📦 **React Query** — API state management

The system converts uploaded documents into embeddings, stores them in a vector database, retrieves relevant chunks during queries, and generates answers grounded in your data.

---

## 🚀 Features

* ✅ Upload PDF / documents
* ✅ Automatic text chunking & embedding
* ✅ Persistent vector storage (ChromaDB)
* ✅ Semantic search retrieval
* ✅ LLM-powered answers (RAG pipeline)
* ✅ Source citation with similarity score
* ✅ Modern React UI
* ✅ FastAPI REST API
* ✅ Local-first (runs fully offline)



### RAG Flow

1. Upload document
2. Text is split into chunks
3. Embeddings are generated
4. Stored in ChromaDB
5. User asks question
6. Relevant chunks retrieved
7. LLM generates grounded answer


## 🧰 Requirements

### Backend

* Python **3.10+**
* Ollama installed
* Node.js **18+**

---

## 🧠 Install Ollama

Install Ollama:

👉 https://ollama.ai

Pull a model:

```bash
ollama pull llama3
```

(or any model your project uses)

---

## ⚙️ Backend Setup (FastAPI)

### 1️⃣ Create virtual environment

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Linux / Mac
```

Windows:

```bash
.venv\Scripts\activate
```

---

### 2️⃣ Install dependencies

```bash
pip install -r requirements.txt
```

---

### 3️⃣ Run API server

```bash
uvicorn main:app --reload
python app.py
```

API available at:

```
http://localhost:8000
```

Swagger docs:

```
http://localhost:8000/docs
```

---

## 🎨 Frontend Setup (React + Vite)

### 1️⃣ Install packages

```bash
cd frontend
npm install
```

---

### 2️⃣ Start development server

```bash
npm run dev
```

Frontend runs at:

```
http://localhost:5173
```

---

## 🔗 API Endpoints

### Health Check

```
GET /health
```

### Ask Question

```
POST /query
```

Request:

```json
{
  "query": "What is this document about?",
  "top_k": 5,
  "min_score": 0.18
}
```

---

### Upload Document

```
POST /upload
```

Uploads file and indexes into vector database.

---

## ⚙️ Environment Configuration

Example `.env`:

```
OLLAMA_MODEL=llama3
VECTOR_DB_PATH=./data/vector_store
```

---

## 🧪 Development Notes


* Vector database persists locally
* Embeddings generated once per upload
* Retrieval configurable via `top_k` & `min_score`

---

## 🚧 Future Improvements

* Streaming responses (ChatGPT-style)
* Conversation memory
* Multi-document collections
* Authentication
* Deployment with Docker

---

## 🤝 Contributing

Pull requests and improvements are welcome.



## 👨‍💻 Author

Built as a learning and production-ready RAG system combining modern AI and web technologies.
