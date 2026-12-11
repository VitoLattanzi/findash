'use client';
import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { classifyFinancialSentiment } from '@/lib/sentiment';

export { classifyFinancialSentiment };

export type SentimentValue = 'positivo' | 'negativo' | 'neutral' | null | undefined;

interface SentimentChipProps {
  sentiment?: SentimentValue;
  title?: string;
}

export const SentimentChip = ({ sentiment, title }: SentimentChipProps) => {
  const resolved = sentiment ?? (title ? classifyFinancialSentiment(title) : 'neutral');

  if (resolved !== 'positivo' && resolved !== 'negativo') {
    return null;
  }

  const isPos = resolved === 'positivo';

  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9.5px] font-mono font-semibold border ${
        isPos
          ? 'bg-teal/15 text-teal border-teal/30'
          : 'bg-red/15 text-red border-red/30'
      }`}
    >
      {isPos ? (
        <>
          <TrendingUp size={10} />
          <span>▲ Alcista</span>
        </>
      ) : (
        <>
          <TrendingDown size={10} />
          <span>▼ Bajista</span>
        </>
      )}
    </span>
  );
};
