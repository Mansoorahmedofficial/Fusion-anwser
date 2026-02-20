// src/components/StatusCards.tsx
import React from 'react';
import { Database, Activity, HardDrive } from 'lucide-react';
import { useDocuments } from '../hooks/useDocuments';

export const StatusCards = () => {
  const { useDocumentCount, useHealthStatus } = useDocuments();
  const { data: countData, isLoading: countLoading } = useDocumentCount();
  const { data: healthData, isLoading: healthLoading } = useHealthStatus();

  const cards = [
    {
      title: 'Documents',
      value: countLoading ? '...' : countData?.total_documents || 0,
      icon: Database,
      color: 'blue',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600',
    },
    {
      title: 'Status',
      value: healthLoading ? '...' : healthData?.status || 'unknown',
      icon: Activity,
      color: 'green',
      bgColor: 'bg-green-50',
      textColor: 'text-green-600',
    },
    {
      title: 'Model',
      value: healthLoading ? '...' : healthData?.model_loaded ? 'Loaded' : 'Not Loaded',
      icon: HardDrive,
      color: 'purple',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-600',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {cards.map((card) => (
        <div key={card.title} className={`${card.bgColor} rounded-lg p-4`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">{card.title}</p>
              <p className={`text-2xl font-semibold ${card.textColor}`}>
                {card.value}
              </p>
            </div>
            <card.icon className={`w-8 h-8 ${card.textColor}`} />
          </div>
        </div>
      ))}
    </div>
  );
};