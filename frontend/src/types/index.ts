export interface Source {
  source: string;
  page: string | number;
  score: number;
  preview: string;
  file_type?: string;
  file_id?: string;
}

export interface QueryResponse {
  answer: string;
  sources: Source[];
  confidence: number;
  context?: string;
}

export interface UploadResponse {
  message: string;
  file_id: string;
  filename: string;
  chunks_created: number;
  status: string;
}

export interface HealthStatus {
  status: string;
  vector_store_documents: number;
  model_loaded: boolean;
}

export interface DocumentCount {
  total_documents: number;
}

export interface QueryRequest {
  query: string;
  top_k?: number;
  min_score?: number;
  return_context?: boolean;
}