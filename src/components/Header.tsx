'use client';

import React from 'react';
import { Download, PanelLeft, Search, ShieldCheck, Sparkles, SquarePen } from 'lucide-react';

interface HeaderProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onNewChat: () => void;
  onOpenSearch: () => void;
  onExportChat: () => void;
  canExport: boolean;
  temporary: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  sidebarOpen,
  onToggleSidebar,
  onNewChat,
  onOpenSearch,
  onExportChat,
  canExport,
  temporary,
}) => {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between px-3 sm:px-4">
      <div className="flex min-w-0 items-center gap-2">
        {!sidebarOpen && (
          <button
            onClick={onToggleSidebar}
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-[#2f2f2f] hover:text-zinc-100"
            title="Open sidebar"
          >
            <PanelLeft className="h-5 w-5" />
          </button>
        )}

        <button
          onClick={onNewChat}
          className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-zinc-100 transition hover:bg-[#2a2a2a]"
          title="Start a new chat"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#10a37f]">
            <Sparkles className="h-4 w-4 text-white" />
          </span>
          <span className="truncate text-lg font-semibold tracking-tight">CoThink</span>
        </button>

        {temporary && (
          <span className="hidden items-center gap-1 rounded-full border border-blue-500/20 bg-blue-500/10 px-2 py-1 text-[11px] text-blue-100 sm:flex">
            <ShieldCheck className="h-3 w-3" />
            Temporary
          </span>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={onOpenSearch}
          className="rounded-lg p-2 text-zinc-400 transition hover:bg-[#2f2f2f] hover:text-zinc-100"
          title="Search conversations"
        >
          <Search className="h-4 w-4" />
        </button>
        <button
          onClick={onExportChat}
          disabled={!canExport}
          className="rounded-lg p-2 text-zinc-400 transition hover:bg-[#2f2f2f] hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
          title="Export current chat as Markdown"
        >
          <Download className="h-4 w-4" />
        </button>
        <button
          onClick={onNewChat}
          className="rounded-lg p-2 text-zinc-400 transition hover:bg-[#2f2f2f] hover:text-zinc-100"
          title="New chat"
        >
          <SquarePen className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
