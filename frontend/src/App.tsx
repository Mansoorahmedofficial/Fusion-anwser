
import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Layout } from "./components/Layout";
import { StatusCards } from "./components/StatusCard";
import { FileUpload } from "./components/FileUpload";
import { QueryInterface } from "./components/QueryInterface";
import { useDocuments } from "./hooks/useDocuments";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Dashboard() {
  const { clearDocuments } = useDocuments();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <button
          onClick={() => clearDocuments.mutate()}
          disabled={clearDocuments.isPending}
          className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 transition-colors text-sm"
        >
          {clearDocuments.isPending ? "Clearing..." : "Clear All Documents"}
        </button>
      </div>

      <StatusCards />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <FileUpload
          onUploadSuccess={() =>
            queryClient.invalidateQueries({ queryKey: ["documentCount"] })
          }
        />
        <QueryInterface />
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Layout>
        <Dashboard />
      </Layout>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

export default App;
