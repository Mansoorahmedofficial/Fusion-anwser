import { useMutation } from "@tanstack/react-query";
import { api } from "../api/client";
import toast from "react-hot-toast";

export const useUpload = () => {
  const uploadFile = useMutation({
    mutationFn: api.uploadFile,
    onSuccess: (data) => {
      toast.success(
        <div>
          <p className="font-semibold">File uploaded successfully!</p>
          <p className="text-sm">{data.filename}</p>
          <p className="text-xs text-gray-500">Status: {data.status}</p>
        </div>,
        { duration: 5000 },
      );
    },
    onError: (error: Error) => {
      toast.error(`Upload failed: ${error.message}`);
    },
  });

  return {
    uploadFile,
  };
};
