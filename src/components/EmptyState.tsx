'use client';

import React from 'react';

interface EmptyStateProps {
  onSelectSuggestion: (prompt: string) => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ onSelectSuggestion }) => {
  const suggestions = [
    {
      text: 'Give me one short lesson each week on running my tech-product store',
      iconColor: 'bg-emerald-500',
      badge: 'Store Growth',
    },
    {
      text: 'Draft a polite follow-up email regarding merchant onboarding verification',
      iconColor: 'bg-blue-500',
      badge: 'Operations',
    },
    {
      text: 'Audit my Shopify product page layout for higher conversion rates',
      iconColor: 'bg-amber-500',
      badge: 'E-commerce',
    },
    {
      text: 'Write a clean TypeScript hook to handle real-time streaming API responses',
      iconColor: 'bg-purple-500',
      badge: 'Development',
    },
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-[42vh] px-4 select-none animate-fadeIn">
      {/* Center Headline */}
      <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-100 mb-8 tracking-tight text-center">
        What’s on your mind today?
      </h1>

      {/* Primary Suggestion - Matching the user's screenshot */}
      <div className="w-full max-w-2xl mt-4 flex flex-col items-center gap-2.5">
        <button
          onClick={() => onSelectSuggestion(suggestions[0].text)}
          className="group flex items-center gap-3 px-4 py-2.5 bg-[#171717] hover:bg-[#212121] border border-[#2f2f2f] hover:border-zinc-500/40 rounded-full transition-all duration-200 shadow-sm text-left max-w-full"
        >
          {/* Multi-color gradient sparkle badge icon matching screenshot */}
          <div className="w-5 h-5 rounded-md bg-gradient-to-tr from-emerald-500 via-amber-400 to-cyan-500 flex items-center justify-center text-[10px] shadow-sm flex-shrink-0">
            ✨
          </div>
          <span className="text-sm text-zinc-300 group-hover:text-zinc-100 truncate">
            {suggestions[0].text}
          </span>
        </button>

        {/* Secondary Suggestions Grid */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-2 mt-3">
          {suggestions.slice(1).map((s, idx) => (
            <button
              key={idx}
              onClick={() => onSelectSuggestion(s.text)}
              className="group p-3 bg-[#171717]/60 hover:bg-[#212121] border border-[#262626] hover:border-[#383838] rounded-xl text-left transition flex flex-col justify-between gap-2"
            >
              <span className="text-xs text-zinc-300 group-hover:text-zinc-100 line-clamp-2 leading-relaxed">
                {s.text}
              </span>
              <span className="text-[10px] text-zinc-500 font-medium">
                {s.badge}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
