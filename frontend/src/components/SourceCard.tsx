import React from 'react';
import { FileText, File as FilePdf, Table, Star } from 'lucide-react';
import type { Source } from '../types';

interface SourceCardProps {
  source: Source;
}

export const SourceCard: React.FC<SourceCardProps> = ({ source }) => {
  const getFileIcon = (fileType?: string) => {
    switch (fileType) {
      case '.pdf':
        return <FilePdf className="w-5 h-5 text-red-500" />;
      case '.csv':
        return <Table className="w-5 h-5 text-green-500" />;
      default:
        return <FileText className="w-5 h-5 text-blue-500" />;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 0.7) return 'text-green-600';
    if (score >= 0.4) return 'text-yellow-600';
    return 'text-gray-600';
  };

  return (
    <div className="border rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          {getFileIcon(source.file_type)}
          <span className="font-medium text-sm">{source.source}</span>
        </div>
        <div className={`flex items-center gap-1 ${getScoreColor(source.score)}`}>
          <Star className="w-4 h-4 fill-current" />
          <span className="text-sm font-medium">{(source.score * 100).toFixed(0)}%</span>
        </div>
      </div>
      
      {source.page !== 'unknown' && (
        <p className="text-xs text-gray-500 mb-2">Page: {source.page}</p>
      )}
      
      <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded">
        {source.preview}
      </p>
    </div>
  );
};