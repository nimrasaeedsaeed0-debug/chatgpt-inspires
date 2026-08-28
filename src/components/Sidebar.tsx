'use client';

import React, { useState } from 'react';
import {
  SquarePen,
  Bookmark,
  FolderKanban,
  Clock,
  Puzzle,
  MoreHorizontal,
  Pin,
  Trash2,
  Edit2,
  Share2,
  ChevronDown,
  ChevronRight,
  Plus,
  Search,
  PanelLeftClose,
  Settings,
  Sparkles,
  MessageSquare,
} from 'lucide-react';
import { Conversation, Project, UserSettings } from '../lib/types';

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
  projects: Project[];
  onOpenProjects: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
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
  projects,
  onOpenProjects,
  onOpenSearch,
  onOpenSettings,
  settings,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [projectsExpanded, setProjectsExpanded] = useState(false);

  const pinnedList = conversations.filter((c) => c.pinned);
  const recentsList = conversations.filter((c) => !c.pinned);

  const startRename = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditTitle(conv.title);
    setMenuOpenId(null);
  };

  const handleRenameSubmit = (id: string) => {
    if (editTitle.trim()) {
      onRenameConversation(id, editTitle.trim());
    }
    setEditingId(null);
  };

  if (!isOpen) return null;

  return (
    <aside className="w-64 h-full bg-[#171717] border-r border-[#2f2f2f] flex flex-col flex-shrink-0 select-none z-30 transition-all duration-300">
      {/* Top Header */}
      <div className="p-3 flex items-center justify-between">
        <button
          onClick={onToggle}
          className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-[#212121] rounded-lg transition"
          title="Close sidebar"
        >
          <PanelLeftClose className="w-5 h-5" />
        </button>

        <button
          onClick={onOpenSearch}
          className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-[#212121] rounded-lg transition"
          title="Search chats"
        >
          <Search className="w-5 h-5" />
        </button>
      </div>

      {/* New Chat Button */}
      <div className="px-3 pb-2">
        <button
          onClick={onNewChat}
          className="w-full flex items-center justify-between px-3 py-2.5 bg-[#212121] hover:bg-[#2a2a2a] text-zinc-100 rounded-xl text-sm font-medium transition border border-[#2f2f2f] shadow-sm group"
        >
          <div className="flex items-center gap-2.5">
            <SquarePen className="w-4 h-4 text-zinc-300 group-hover:text-emerald-400 transition" />
            <span>New chat</span>
          </div>
          <span className="text-[11px] text-zinc-500 font-mono">⌘K</span>
        </button>
      </div>

      {/* Primary Navigation items */}
      <div className="px-3 py-1 space-y-0.5 text-sm text-zinc-300">
        <button
          onClick={() => {}}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#212121] hover:text-zinc-100 transition text-left"
        >
          <Bookmark className="w-4 h-4 text-zinc-400" />
          <span>Library</span>
        </button>

        <div className="group">
          <div className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[#212121] hover:text-zinc-100 transition cursor-pointer">
            <div
              className="flex items-center gap-3 flex-1"
              onClick={() => setProjectsExpanded(!projectsExpanded)}
            >
              <FolderKanban className="w-4 h-4 text-zinc-400" />
              <span>Projects</span>
              {projectsExpanded ? (
                <ChevronDown className="w-3.5 h-3.5 text-zinc-500 ml-auto mr-1" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-zinc-500 ml-auto mr-1" />
              )}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenProjects();
              }}
              className="p-1 hover:bg-[#2a2a2a] rounded text-zinc-400 hover:text-emerald-400"
              title="Add new project"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {projectsExpanded && (
            <div className="pl-9 pr-2 py-1 space-y-1">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="text-xs text-zinc-400 hover:text-zinc-200 py-1 px-2 rounded hover:bg-[#212121] truncate cursor-pointer"
                >
                  📁 {proj.title}
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={() => {}}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#212121] hover:text-zinc-100 transition text-left"
        >
          <Clock className="w-4 h-4 text-zinc-400" />
          <span>Scheduled</span>
        </button>

        <button
          onClick={() => {}}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#212121] hover:text-zinc-100 transition text-left"
        >
          <Puzzle className="w-4 h-4 text-zinc-400" />
          <span>Plugins</span>
        </button>

        <button
          onClick={() => {}}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#212121] hover:text-zinc-100 transition text-left"
        >
          <MoreHorizontal className="w-4 h-4 text-zinc-400" />
          <span>More</span>
        </button>
      </div>

      {/* Scrollable Chat History */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
        {/* Pinned Section */}
        {pinnedList.length > 0 && (
          <div>
            <div className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase px-3 py-1 flex items-center gap-1.5">
              <Pin className="w-3 h-3 text-zinc-400" />
              <span>Pinned</span>
            </div>
            <div className="space-y-0.5">
              {pinnedList.map((conv) => renderConversationItem(conv))}
            </div>
          </div>
        )}

        {/* Recents Section */}
        <div>
          <div className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase px-3 py-1 flex items-center justify-between">
            <span>Recents</span>
          </div>
          <div className="space-y-0.5">
            {recentsList.length === 0 ? (
              <div className="px-3 py-2 text-xs text-zinc-500 italic">No recent chats</div>
            ) : (
              recentsList.map((conv) => renderConversationItem(conv))
            )}
          </div>
        </div>
      </div>

      {/* User Profile Footer */}
      <div className="p-3 border-t border-[#2f2f2f] bg-[#141414]">
        <div
          onClick={onOpenSettings}
          className="flex items-center justify-between p-2 rounded-xl hover:bg-[#212121] cursor-pointer transition group"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-xs text-white shadow-md ring-1 ring-emerald-400/30">
              AR
            </div>
            <div className="flex flex-col text-left">
              <span className="text-sm font-medium text-zinc-200 group-hover:text-white leading-tight">
                {settings.userName || 'Ahmad raza'}
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] font-semibold bg-zinc-800 text-emerald-400 px-1.5 py-0.2 rounded border border-emerald-500/20">
                  {settings.userTier || 'Plus'}
                </span>
              </div>
            </div>
          </div>
          <Settings className="w-4 h-4 text-zinc-500 group-hover:text-zinc-300 transition" />
        </div>
      </div>
    </aside>
  );

  function renderConversationItem(conv: Conversation) {
    const isActive = activeConvId === conv.id;
    const isEditing = editingId === conv.id;

    return (
      <div
        key={conv.id}
        onClick={() => onSelectConversation(conv.id)}
        className={`group relative flex items-center justify-between px-3 py-2 rounded-lg text-sm transition cursor-pointer ${
          isActive
            ? 'bg-[#212121] text-white font-medium'
            : 'text-zinc-300 hover:bg-[#1f1f1f] hover:text-zinc-100'
        }`}
      >
        {isEditing ? (
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={() => handleRenameSubmit(conv.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRenameSubmit(conv.id);
              if (e.key === 'Escape') setEditingId(null);
            }}
            autoFocus
            className="w-full bg-[#121212] text-xs text-white px-2 py-1 rounded border border-emerald-500 focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <div className="flex items-center gap-2.5 truncate flex-1">
            <MessageSquare className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />
            <span className="truncate text-xs">{conv.title}</span>
          </div>
        )}

        {/* Action icons on hover */}
        {!isEditing && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onTogglePin(conv.id);
              }}
              className="p-1 hover:bg-[#2c2c2c] rounded text-zinc-400 hover:text-zinc-200"
              title={conv.pinned ? 'Unpin chat' : 'Pin chat'}
            >
              <Pin className={`w-3 h-3 ${conv.pinned ? 'text-emerald-400 fill-emerald-400' : ''}`} />
            </button>
            <button
              onClick={(e) => startRename(conv, e)}
              className="p-1 hover:bg-[#2c2c2c] rounded text-zinc-400 hover:text-zinc-200"
              title="Rename"
            >
              <Edit2 className="w-3 h-3" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteConversation(conv.id);
              }}
              className="p-1 hover:bg-[#2c2c2c] rounded text-zinc-400 hover:text-rose-400"
              title="Delete chat"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
    );
  }
};
