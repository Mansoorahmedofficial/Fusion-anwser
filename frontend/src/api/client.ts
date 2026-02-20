import axios from "axios";
import type {
  QueryRequest,
  QueryResponse,
  UploadResponse,
  HealthStatus,
  DocumentCount,
} from "../types";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const api = {

  uploadFile: async (file: File): Promise<UploadResponse> => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await axios.post(`${API_BASE_URL}/upload`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },


  queryDocuments: async (request: QueryRequest): Promise<QueryResponse> => {
    const response = await apiClient.post("/query", request);
    return response.data;
  },

  
  getHealth: async (): Promise<HealthStatus> => {
    const response = await apiClient.get("/health");
    return response.data;
  },


  getDocumentCount: async (): Promise<DocumentCount> => {
    const response = await apiClient.get("/documents/count");
    return response.data;
  },


  clearDocuments: async (): Promise<{ message: string }> => {
    const response = await apiClient.delete("/documents/clear");
    return response.data;
  },
};
