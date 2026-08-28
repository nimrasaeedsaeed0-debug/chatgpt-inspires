'use client';

import React, { useState, useMemo } from 'react';
import { Archive, ArrowRight, MessageSquare, Paperclip, Search, Tag, X } from 'lucide-react';
import { Conversation } from '../lib/types';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  conversations: Conversation[];
  onSelectConversation: (id: string) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  conversations,
  onSelectConversation,
}) => {
  const [query, setQuery] = useState('');

  const filteredConversations = useMemo(() => {
    const q = query.trim().toLowerCase();
    const scored = conversations.map((conversation) => {
      const haystack = [
        conversation.title,
        conversation.model,
        ...(conversation.tags || []),
        ...conversation.messages.map((message) => message.content),
        ...conversation.messages.flatMap((message) => message.attachments?.map((attachment) => attachment.name) || []),
      ].join(' ').toLowerCase();

      let score = 0;
      if (!q) score = conversation.pinned ? 3 : 1;
      if (conversation.title.toLowerCase().includes(q)) score += 8;
      if ((conversation.tags || []).some((tag) => tag.toLowerCase().includes(q))) score += 5;
      if (conversation.model.toLowerCase().includes(q)) score += 3;
      if (haystack.includes(q)) score += 2;

      return { conversation, score };
    });

    return scored
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || b.conversation.updatedAt - a.conversation.updatedAt)
      .slice(0, q ? 20 : 8)
      .map((item) => item.conversation);
  }, [query, conversations]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-3 pt-20 backdrop-blur-sm">
      <div className="flex w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#3a3a3a] bg-[#212121] shadow-2xl">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-[#333333] px-4 py-3">
          <Search className="w-5 h-5 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations and messages..."
            autoFocus
            className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-500 outline-none"
          />
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 transition hover:bg-[#303030] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-96 space-y-1 overflow-y-auto p-2">
          {filteredConversations.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              No conversations found matching "{query}"
            </div>
          ) : (
            filteredConversations.map((conv) => (
              <div
                key={conv.id}
                onClick={() => {
                  onSelectConversation(conv.id);
                  onClose();
                }}
                className="group flex cursor-pointer items-center justify-between rounded-xl p-3 transition hover:bg-[#2f2f2f]"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#303030] text-zinc-400">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <div className="text-sm font-medium text-zinc-200 group-hover:text-white truncate">
                      {conv.title}
                    </div>
                    <div className="text-xs text-zinc-500 truncate">
                      {conv.messages[0]?.content || 'Empty chat'}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-zinc-500">
                      {conv.archived && (
                        <span className="flex items-center gap-1 rounded bg-[#333333] px-1.5 py-0.5">
                          <Archive className="h-3 w-3" />
                          archived
                        </span>
                      )}
                      {conv.messages.some((message) => message.attachments?.length) && (
                        <span className="flex items-center gap-1 rounded bg-[#333333] px-1.5 py-0.5">
                          <Paperclip className="h-3 w-3" />
                          files
                        </span>
                      )}
                      {(conv.tags || []).slice(0, 3).map((tag) => (
                        <span key={tag} className="flex items-center gap-1 rounded bg-[#333333] px-1.5 py-0.5">
                          <Tag className="h-3 w-3" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity ml-2 flex-shrink-0" />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
