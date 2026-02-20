// src/components/QueryInterface.tsx
import React, { useState } from "react";
import { Search, Settings, ChevronDown } from "lucide-react";
import { useQueryDocuments } from "../hooks/useQuery";
import { SourceCard } from "./SourceCard";
import ReactMarkdown from "react-markdown";
import type { QueryResponse } from "../types";

export const QueryInterface = () => {
  const [query, setQuery] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [topK, setTopK] = useState(5);
  const [minScore, setMinScore] = useState(0.2);
  const [result, setResult] = useState<QueryResponse | null>(null);

  const { queryDocuments } = useQueryDocuments();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    const response = await queryDocuments.mutateAsync({
      query,
      top_k: topK,
      min_score: minScore,
      return_context: true,
    });

    setResult(response);
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
        <Search className="w-5 h-5" />
        Query Documents
      </h2>

      <form onSubmit={handleSubmit}>
        <div className="flex gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask a question about your documents..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={queryDocuments.isPending}
          />
          <button
            type="submit"
            disabled={queryDocuments.isPending || !query.trim()}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {queryDocuments.isPending ? "Searching..." : "Ask"}
          </button>
        </div>

        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowSettings(!showSettings)}
            className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"
          >
            <Settings className="w-4 h-4" />
            Advanced Settings
            <ChevronDown
              className={`w-4 h-4 transition-transform ${showSettings ? "rotate-180" : ""}`}
            />
          </button>

          {showSettings && (
            <div className="mt-3 p-4 bg-gray-50 rounded-lg grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Top K Results: {topK}
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={topK}
                  onChange={(e) => setTopK(parseInt(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Min Score: {minScore.toFixed(2)}
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={minScore}
                  onChange={(e) => setMinScore(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>
          )}
        </div>
      </form>

      {queryDocuments.isPending && (
        <div className="mt-6 text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-2 text-gray-600">Searching through documents...</p>
        </div>
      )}

      {result && (
        <div className="mt-6">
          <div className="mb-4 p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold">Answer</h3>
              <span className="text-sm text-gray-600">
                Confidence: {(result.confidence * 100).toFixed(1)}%
              </span>
            </div>
            <div className="prose max-w-none">
              <ReactMarkdown>{result.answer}</ReactMarkdown>
            </div>
          </div>

          {result.sources.length > 0 && (
            <div>
              <h3 className="font-semibold mb-3">
                Sources ({result.sources.length})
              </h3>
              <div className="space-y-3">
                {result.sources.map((source, index) => (
                  <SourceCard key={index} source={source} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
