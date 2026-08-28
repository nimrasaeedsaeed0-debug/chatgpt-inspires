'use client';

import React, { useState } from 'react';
import {
  Brain,
  Archive,
  Edit2,
  MessageSquare,
  PanelLeftClose,
  Pin,
  Search,
  Settings,
  SquarePen,
  Trash2,
} from 'lucide-react';
import { Conversation, UserSettings } from '../lib/types';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  conversations: Conversation[];
  activeConvId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  onRenameConversation: (id: string, newTitle: string) => void;
  onTogglePin: (id: string) => void;
  onToggleArchive: (id: string) => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onOpenMemory: () => void;
  settings: UserSettings;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onToggle,
  conversations,
  activeConvId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  onRenameConversation,
  onTogglePin,
  onToggleArchive,
  onOpenSearch,
  onOpenSettings,
  onOpenMemory,
  settings,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const pinnedConversations = conversations.filter((conversation) => conversation.pinned);
  const recentConversations = conversations.filter((conversation) => !conversation.pinned);

  const startRename = (conversation: Conversation, event: React.MouseEvent) => {
    event.stopPropagation();
    setEditingId(conversation.id);
    setEditTitle(conversation.title);
  };

  const submitRename = (id: string) => {
    if (editTitle.trim()) onRenameConversation(id, editTitle.trim());
    setEditingId(null);
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 overflow-hidden border-r bg-[#171717] transition-[width,transform,border-color] duration-200 ease-out md:relative md:z-auto ${
        isOpen
          ? 'w-[280px] translate-x-0 border-[#2f2f2f]'
          : 'w-[280px] -translate-x-full border-transparent md:w-0 md:translate-x-0'
      }`}
      aria-hidden={!isOpen}
    >
      <div className="flex h-full w-[280px] flex-col">
      <div className="flex items-center justify-between px-3 py-3">
        <button
          onClick={onToggle}
          className="rounded-lg p-2 text-zinc-400 transition hover:bg-[#2a2a2a] hover:text-zinc-100"
          title="Close sidebar"
        >
          <PanelLeftClose className="h-5 w-5" />
        </button>

        <button
          onClick={onOpenSearch}
          className="rounded-lg p-2 text-zinc-400 transition hover:bg-[#2a2a2a] hover:text-zinc-100"
          title="Search chats"
        >
          <Search className="h-5 w-5" />
        </button>
      </div>

      <div className="px-3 pb-3">
        <button
          onClick={onNewChat}
          className="flex w-full items-center justify-between rounded-xl border border-[#333333] bg-[#212121] px-3 py-2.5 text-sm font-medium text-zinc-100 transition hover:bg-[#2a2a2a]"
        >
          <span className="flex items-center gap-2.5">
            <SquarePen className="h-4 w-4 text-zinc-300" />
            New chat
          </span>
          <span className="hidden font-mono text-[11px] text-zinc-500 sm:inline">Ctrl K</span>
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {conversations.length === 0 ? (
          <div className="px-3 py-8 text-center text-sm text-zinc-500">
            Your chats will appear here after you send a message.
          </div>
        ) : (
          <div className="space-y-5">
            {pinnedConversations.length > 0 && (
              <ConversationGroup
                title="Pinned"
                conversations={pinnedConversations}
                activeConvId={activeConvId}
                editingId={editingId}
                editTitle={editTitle}
                setEditTitle={setEditTitle}
                onSelectConversation={onSelectConversation}
                onTogglePin={onTogglePin}
                onToggleArchive={onToggleArchive}
                onDeleteConversation={onDeleteConversation}
                startRename={startRename}
                submitRename={submitRename}
              />
            )}

            <ConversationGroup
              title="Recent"
              conversations={recentConversations}
              activeConvId={activeConvId}
              editingId={editingId}
              editTitle={editTitle}
              setEditTitle={setEditTitle}
              onSelectConversation={onSelectConversation}
              onTogglePin={onTogglePin}
              onToggleArchive={onToggleArchive}
              onDeleteConversation={onDeleteConversation}
              startRename={startRename}
              submitRename={submitRename}
            />
          </div>
        )}
      </div>

      <div className="space-y-2 border-t border-[#2f2f2f] p-3">
        <button
          onClick={onOpenMemory}
          className="flex w-full items-center gap-3 rounded-xl p-2 text-left text-sm text-zinc-300 transition hover:bg-[#212121] hover:text-white"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#3a3a3a] bg-[#262626] text-[#88e0c5]">
            <Brain className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block font-medium">Memory</span>
            <span className="block truncate text-xs text-zinc-500">Project context</span>
          </span>
        </button>
        <button
          onClick={onOpenSettings}
          className="flex w-full items-center justify-between rounded-xl p-2 text-left transition hover:bg-[#212121]"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#10a37f] text-xs font-bold text-white">
              {initials(settings.userName)}
            </span>
            <span className="truncate text-sm font-medium text-zinc-200">
              {settings.userName || 'User'}
            </span>
          </span>
          <Settings className="h-4 w-4 shrink-0 text-zinc-500" />
        </button>
      </div>
      </div>
    </aside>
  );
};

interface ConversationGroupProps {
  title: string;
  conversations: Conversation[];
  activeConvId: string | null;
  editingId: string | null;
  editTitle: string;
  setEditTitle: (value: string) => void;
  onSelectConversation: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleArchive: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  startRename: (conversation: Conversation, event: React.MouseEvent) => void;
  submitRename: (id: string) => void;
}

const ConversationGroup: React.FC<ConversationGroupProps> = ({
  title,
  conversations,
  activeConvId,
  editingId,
  editTitle,
  setEditTitle,
  onSelectConversation,
  onTogglePin,
  onToggleArchive,
  onDeleteConversation,
  startRename,
  submitRename,
}) => (
  <div>
    <div className="px-3 pb-1 text-xs font-medium text-zinc-500">{title}</div>
    <div className="space-y-1">
      {conversations.length === 0 ? (
        <div className="px-3 py-2 text-xs text-zinc-500">No chats yet</div>
      ) : (
        conversations.map((conversation) => {
          const isActive = activeConvId === conversation.id;
          const isEditing = editingId === conversation.id;

          return (
            <div
              key={conversation.id}
              onClick={() => onSelectConversation(conversation.id)}
              className={`group flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                isActive
                  ? 'bg-[#2a2a2a] text-white'
                  : 'text-zinc-300 hover:bg-[#212121] hover:text-zinc-100'
              }`}
            >
              {isEditing ? (
                <input
                  type="text"
                  value={editTitle}
                  onChange={(event) => setEditTitle(event.target.value)}
                  onBlur={() => submitRename(conversation.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') submitRename(conversation.id);
                    if (event.key === 'Escape') submitRename(conversation.id);
                  }}
                  autoFocus
                  className="min-w-0 flex-1 rounded-md border border-[#565656] bg-[#212121] px-2 py-1 text-xs text-white outline-none"
                  onClick={(event) => event.stopPropagation()}
                />
              ) : (
                <>
                  <MessageSquare className="h-4 w-4 shrink-0 text-zinc-500" />
                  <span className="min-w-0 flex-1 truncate">{conversation.title}</span>
                  {conversation.tags && conversation.tags.length > 0 && (
                    <span className="hidden shrink-0 rounded-full bg-[#333333] px-1.5 py-0.5 text-[10px] text-zinc-400 xl:inline">
                      {conversation.tags[0]}
                    </span>
                  )}
                  <span className="flex shrink-0 items-center gap-1 opacity-0 transition group-hover:opacity-100">
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        onTogglePin(conversation.id);
                      }}
                      className="rounded-md p-1 text-zinc-500 transition hover:bg-[#333333] hover:text-zinc-200"
                      title={conversation.pinned ? 'Unpin chat' : 'Pin chat'}
                    >
                      <Pin className={`h-3.5 w-3.5 ${conversation.pinned ? 'fill-zinc-300 text-zinc-300' : ''}`} />
                    </button>
                    <button
                      onClick={(event) => startRename(conversation, event)}
                      className="rounded-md p-1 text-zinc-500 transition hover:bg-[#333333] hover:text-zinc-200"
                      title="Rename chat"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        onToggleArchive(conversation.id);
                      }}
                      className="rounded-md p-1 text-zinc-500 transition hover:bg-[#333333] hover:text-zinc-200"
                      title="Archive chat"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        onDeleteConversation(conversation.id);
                      }}
                      className="rounded-md p-1 text-zinc-500 transition hover:bg-[#333333] hover:text-red-400"
                      title="Delete chat"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </>
              )}
            </div>
          );
        })
      )}
    </div>
  </div>
);

function initials(name: string) {
  return (name || 'User')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}
