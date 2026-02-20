
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import toast from 'react-hot-toast';

export const useDocuments = () => {
  const queryClient = useQueryClient();


  const useDocumentCount = () => {
    return useQuery({
      queryKey: ['documentCount'],
      queryFn: api.getDocumentCount,
      refetchInterval: 5000, 
    });
  };

  
  const useHealthStatus = () => {
    return useQuery({
      queryKey: ['health'],
      queryFn: api.getHealth,
      refetchInterval: 10000,
    });
  };

  const clearDocuments = useMutation({
    mutationFn: api.clearDocuments,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documentCount'] });
      queryClient.invalidateQueries({ queryKey: ['health'] });
      toast.success('All documents cleared successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to clear documents: ${error.message}`);
    },
  });

  return {
    useDocumentCount,
    useHealthStatus,
    clearDocuments,
  };
};