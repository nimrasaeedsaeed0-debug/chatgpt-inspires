'use client';

import React from 'react';
import {
  PanelLeft,
  SquarePen,
  Share2,
  RotateCcw,
  Sparkles,
  Search,
} from 'lucide-react';

interface HeaderProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  activeMode: 'chat' | 'work';
  onModeChange: (mode: 'chat' | 'work') => void;
  onNewChat: () => void;
  onRefresh: () => void;
  onShare: () => void;
  onOpenSearch: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  sidebarOpen,
  onToggleSidebar,
  activeMode,
  onModeChange,
  onNewChat,
  onRefresh,
  onShare,
  onOpenSearch,
}) => {
  return (
    <header className="h-14 w-full flex items-center justify-between px-4 z-20 select-none bg-transparent">
      {/* Left side */}
      <div className="flex items-center gap-2">
        {!sidebarOpen && (
          <button
            onClick={onToggleSidebar}
            className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-[#212121] rounded-lg transition"
            title="Open sidebar"
          >
            <PanelLeft className="w-5 h-5" />
          </button>
        )}
        <div className="flex items-center gap-2 font-semibold text-lg text-zinc-100 cursor-pointer" onClick={onNewChat}>
          <div className="w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center text-black font-bold text-xs">
            <Sparkles className="w-4 h-4 text-black fill-black" />
          </div>
          <span className="tracking-tight">ChatGPT</span>
        </div>
      </div>

      {/* Center: Chat / Work pill switch */}
      <div className="flex items-center bg-[#171717] border border-[#2f2f2f] p-0.5 rounded-full">
        <button
          onClick={() => onModeChange('chat')}
          className={`px-4 py-1 rounded-full text-xs font-medium transition ${
            activeMode === 'chat'
              ? 'bg-[#2f2f2f] text-white shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Chat
        </button>
        <button
          onClick={() => onModeChange('work')}
          className={`px-4 py-1 rounded-full text-xs font-medium transition ${
            activeMode === 'work'
              ? 'bg-[#2f2f2f] text-white shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Work
        </button>
      </div>

      {/* Right side actions */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onOpenSearch}
          className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-[#212121] rounded-lg transition"
          title="Search conversations"
        >
          <Search className="w-4 h-4" />
        </button>

        <button
          onClick={onShare}
          className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-[#212121] rounded-lg transition"
          title="Share conversation"
        >
          <Share2 className="w-4 h-4" />
        </button>

        <button
          onClick={onRefresh}
          className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-[#212121] rounded-lg transition"
          title="Reset view"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          onClick={onNewChat}
          className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-[#212121] rounded-lg transition"
          title="New Chat"
        >
          <SquarePen className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
