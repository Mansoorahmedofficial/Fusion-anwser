import { useMutation } from "@tanstack/react-query";
import { api } from "../api/client";
import toast from "react-hot-toast";
import type {QueryRequest} from '../types'

export const useQueryDocuments = () => {
  const queryDocuments = useMutation({
    mutationFn: (request: QueryRequest) => api.queryDocuments(request),
    onError: (error: Error) => {
      toast.error(`Query failed: ${error.message}`);
    },
  });

  return {
    queryDocuments,
  };
};
