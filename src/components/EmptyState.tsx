'use client';

import React from 'react';
import { Code2, Compass, FileText, Lightbulb } from 'lucide-react';

interface EmptyStateProps {
  onSelectSuggestion: (prompt: string) => void;
}

const suggestions = [
  {
    text: 'Explain a difficult concept in simple language',
    icon: Lightbulb,
  },
  {
    text: 'Turn my rough idea into a clear action plan',
    icon: Compass,
  },
  {
    text: 'Draft a polished professional email',
    icon: FileText,
  },
  {
    text: 'Review this code and suggest improvements',
    icon: Code2,
  },
];

export const EmptyState: React.FC<EmptyStateProps> = ({ onSelectSuggestion }) => {
  return (
    <div className="flex w-full flex-col items-center px-4 text-center">
      <h1 className="mb-8 text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
        What can I help with?
      </h1>

      <div className="grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
        {suggestions.map((suggestion) => {
          const Icon = suggestion.icon;

          return (
            <button
              key={suggestion.text}
              onClick={() => onSelectSuggestion(suggestion.text)}
              className="flex items-center gap-3 rounded-2xl border border-[#3a3a3a] bg-[#262626] p-4 text-left text-sm text-zinc-200 transition hover:border-[#555555] hover:bg-[#2f2f2f]"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#303030] text-zinc-300">
                <Icon className="h-4 w-4" />
              </span>
              <span className="leading-5">{suggestion.text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
