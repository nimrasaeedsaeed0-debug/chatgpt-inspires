'use client';

import React, { useEffect, useState } from 'react';
import { Brain, Check, Database, Download, Loader2, Plus, Save, Sliders, Trash2, User, X } from 'lucide-react';
import { ModelSelector } from './ModelSelector';
import { Conversation, MemoryCategory, MemoryState, ModelInfo, UserSettings } from '../lib/types';

interface SettingsModalProps {
  isOpen: boolean;
  initialTab?: SettingsTab;
  onClose: () => void;
  settings: UserSettings;
  onSaveSettings: (newSettings: UserSettings) => void;
  conversations: Conversation[];
  onClearAllConversations: () => void;
  onExportChat: () => void;
  models: ModelInfo[];
  modelsLoading: boolean;
  modelsError?: string;
}

export type SettingsTab = 'general' | 'instructions' | 'memory' | 'data';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  initialTab = 'general',
  onClose,
  settings,
  onSaveSettings,
  conversations,
  onClearAllConversations,
  onExportChat,
  models,
  modelsLoading,
  modelsError,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [formData, setFormData] = useState<UserSettings>(settings);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [memory, setMemory] = useState<MemoryState>(EMPTY_MEMORY_STATE);
  const [memoryConfigured, setMemoryConfigured] = useState(false);
  const [memoryLoading, setMemoryLoading] = useState(false);
  const [memorySaving, setMemorySaving] = useState(false);
  const [memoryError, setMemoryError] = useState('');
  const [memorySaved, setMemorySaved] = useState(false);
  const [newMemory, setNewMemory] = useState('');
  const [newCategory, setNewCategory] = useState<MemoryCategory>('preference');

  useEffect(() => {
    if (isOpen) setFormData(settings);
  }, [isOpen, settings]);

  useEffect(() => {
    if (isOpen) setActiveTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setMemoryLoading(true);
    setMemoryError('');

    const loadMemory = async () => {
      try {
        const response = await fetch('/api/memory');
        const json = await response.json();
        if (cancelled) return;

        setMemoryConfigured(Boolean(json.configured));
        setMemory(normalizeClientMemory(json.memory));
        if (!json.configured && json.error) setMemoryError(json.error);
      } catch {
        if (!cancelled) setMemoryError('Could not load saved memory.');
      } finally {
        if (!cancelled) setMemoryLoading(false);
      }
    };

    void loadMemory();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveSettings(formData);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1800);
  };

  const handleExportJSON = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(conversations, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `cothink_export_${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const addMemory = () => {
    const content = newMemory.trim();
    if (!content) return;

    const now = Date.now();
    setMemory((previous) => ({
      ...previous,
      memories: [
        {
          id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `memory-${now}`,
          content,
          category: newCategory,
          active: true,
          createdAt: now,
          updatedAt: now,
        },
        ...previous.memories,
      ].slice(0, 80),
    }));
    setNewMemory('');
  };

  const saveMemory = async () => {
    setMemorySaving(true);
    setMemoryError('');
    setMemorySaved(false);

    try {
      const response = await fetch('/api/memory', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memory }),
      });
      const json = await response.json();

      if (!response.ok) throw new Error(json.error || 'Could not save memory.');

      setMemoryConfigured(true);
      setMemory(normalizeClientMemory(json.memory));
      setMemorySaved(true);
      setTimeout(() => setMemorySaved(false), 1800);
    } catch (error: any) {
      setMemoryError(error?.message || 'Could not save memory.');
    } finally {
      setMemorySaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm">
      <div className="flex h-[min(620px,calc(100dvh-24px))] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#3a3a3a] bg-[#212121] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#333333] px-5 py-4">
          <h2 className="text-base font-semibold text-white">Settings</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-[#303030] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          <nav className="flex shrink-0 gap-1 border-b border-[#333333] bg-[#171717] p-2 sm:w-48 sm:flex-col sm:border-b-0 sm:border-r">
            <TabButton
              active={activeTab === 'general'}
              icon={<User className="h-4 w-4" />}
              label="General"
              onClick={() => setActiveTab('general')}
            />
            <TabButton
              active={activeTab === 'instructions'}
              icon={<Sliders className="h-4 w-4" />}
              label="Instructions"
              onClick={() => setActiveTab('instructions')}
            />
            <TabButton
              active={activeTab === 'memory'}
              icon={<Brain className="h-4 w-4" />}
              label="Memory"
              onClick={() => setActiveTab('memory')}
            />
            <TabButton
              active={activeTab === 'data'}
              icon={<Database className="h-4 w-4" />}
              label="Data"
              onClick={() => setActiveTab('data')}
            />
          </nav>

          <div className="min-h-0 flex-1 overflow-y-auto p-5 text-sm text-zinc-200">
            {activeTab === 'general' && (
              <div className="space-y-5">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Display name
                  </label>
                  <input
                    type="text"
                    value={formData.userName}
                    onChange={(event) => setFormData({ ...formData, userName: event.target.value })}
                    className="w-full rounded-xl border border-[#444444] bg-[#2f2f2f] px-3 py-2 text-sm text-white outline-none transition focus:border-[#666666]"
                  />
                </div>

                <div className="relative">
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Default model
                  </label>
                  <div className="flex rounded-xl border border-[#444444] bg-[#2f2f2f] p-2">
                    <ModelSelector
                      models={models}
                      selectedModel={formData.defaultModel}
                      onSelectModel={(model) => setFormData({ ...formData, defaultModel: model })}
                      loading={modelsLoading}
                      error={modelsError}
                    />
                  </div>
                </div>

                <label className="flex items-center justify-between rounded-xl border border-[#3a3a3a] bg-[#262626] p-3">
                  <span>
                    <span className="block font-medium text-white">Sound effects</span>
                    <span className="block text-xs text-zinc-400">Used only for local browser feedback.</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={formData.soundEffects}
                    onChange={(event) =>
                      setFormData({ ...formData, soundEffects: event.target.checked })
                    }
                    className="h-4 w-4 accent-[#10a37f]"
                  />
                </label>
              </div>
            )}

            {activeTab === 'instructions' && (
              <div className="space-y-5">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    What should CoThink know about you?
                  </label>
                  <textarea
                    rows={5}
                    value={formData.customInstructions.aboutUser}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        customInstructions: {
                          ...formData.customInstructions,
                          aboutUser: event.target.value,
                        },
                      })
                    }
                    className="w-full resize-none rounded-xl border border-[#444444] bg-[#2f2f2f] p-3 text-sm leading-6 text-white outline-none transition focus:border-[#666666]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    How should CoThink respond?
                  </label>
                  <textarea
                    rows={5}
                    value={formData.customInstructions.responseStyle}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        customInstructions: {
                          ...formData.customInstructions,
                          responseStyle: event.target.value,
                        },
                      })
                    }
                    className="w-full resize-none rounded-xl border border-[#444444] bg-[#2f2f2f] p-3 text-sm leading-6 text-white outline-none transition focus:border-[#666666]"
                  />
                </div>
              </div>
            )}

            {activeTab === 'memory' && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-[#3a3a3a] bg-[#262626] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold text-white">Persistent memory</div>
                      <p className="mt-1 text-xs leading-5 text-zinc-400">
                        Saved memories are stored server-side in Supabase and added to future model requests when active.
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] ${
                        memoryConfigured ? 'bg-[#10a37f]/15 text-[#88e0c5]' : 'bg-yellow-500/10 text-yellow-200'
                      }`}
                    >
                      {memoryConfigured ? 'Connected' : 'Setup needed'}
                    </span>
                  </div>

                  {memoryError && (
                    <div className="mt-3 rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-3 text-xs leading-5 text-yellow-100">
                      {memoryError}
                    </div>
                  )}
                </div>

                {memoryLoading ? (
                  <div className="flex items-center gap-2 rounded-xl border border-[#3a3a3a] bg-[#262626] p-4 text-sm text-zinc-300">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading memory
                  </div>
                ) : (
                  <>
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                          Project name
                        </label>
                        <input
                          type="text"
                          value={memory.projectName}
                          onChange={(event) =>
                            setMemory({ ...memory, projectName: event.target.value.slice(0, 80) })
                          }
                          className="w-full rounded-xl border border-[#444444] bg-[#2f2f2f] px-3 py-2 text-sm text-white outline-none transition focus:border-[#666666]"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                          Project context
                        </label>
                        <textarea
                          rows={4}
                          value={memory.projectContext}
                          onChange={(event) =>
                            setMemory({ ...memory, projectContext: event.target.value.slice(0, 5000) })
                          }
                          placeholder="Example: CoThink is a multi-model AI app for paid users. Prioritize polished UX, secure provider routing, and useful productivity workflows."
                          className="w-full resize-none rounded-xl border border-[#444444] bg-[#2f2f2f] p-3 text-sm leading-6 text-white outline-none transition focus:border-[#666666]"
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#3a3a3a] bg-[#262626] p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-semibold text-white">Saved facts</div>
                          <div className="text-xs text-zinc-400">Turn memories off without deleting them.</div>
                        </div>
                        <span className="text-xs text-zinc-500">{memory.memories.length}/80</span>
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row">
                        <select
                          value={newCategory}
                          onChange={(event) => setNewCategory(event.target.value as MemoryCategory)}
                          className="rounded-xl border border-[#444444] bg-[#2f2f2f] px-3 py-2 text-xs text-zinc-100 outline-none"
                        >
                          {MEMORY_CATEGORIES.map((category) => (
                            <option key={category} value={category}>
                              {categoryLabel(category)}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={newMemory}
                          onChange={(event) => setNewMemory(event.target.value.slice(0, 900))}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') addMemory();
                          }}
                          placeholder="Add a useful fact CoThink should remember"
                          className="min-w-0 flex-1 rounded-xl border border-[#444444] bg-[#2f2f2f] px-3 py-2 text-sm text-white outline-none transition focus:border-[#666666]"
                        />
                        <button
                          type="button"
                          onClick={addMemory}
                          disabled={!newMemory.trim()}
                          className="flex items-center justify-center gap-2 rounded-xl bg-[#383838] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#444444] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add
                        </button>
                      </div>

                      <div className="mt-3 space-y-2">
                        {memory.memories.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-[#444444] p-4 text-center text-xs text-zinc-500">
                            No saved memories yet.
                          </div>
                        ) : (
                          memory.memories.map((entry) => (
                            <div
                              key={entry.id}
                              className={`animate-rise rounded-xl border p-3 transition ${
                                entry.active
                                  ? 'border-[#444444] bg-[#2f2f2f]'
                                  : 'border-[#333333] bg-[#202020] opacity-70'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMemory((previous) => ({
                                      ...previous,
                                      memories: previous.memories.map((item) =>
                                        item.id === entry.id
                                          ? { ...item, active: !item.active, updatedAt: Date.now() }
                                          : item
                                      ),
                                    }))
                                  }
                                  className={`mt-0.5 rounded-full px-2 py-1 text-[11px] transition ${
                                    entry.active
                                      ? 'bg-[#10a37f]/15 text-[#88e0c5]'
                                      : 'bg-[#3a3a3a] text-zinc-400'
                                  }`}
                                >
                                  {entry.active ? 'Active' : 'Off'}
                                </button>
                                <div className="min-w-0 flex-1">
                                  <div className="mb-1 text-[11px] uppercase tracking-wide text-zinc-500">
                                    {categoryLabel(entry.category)}
                                  </div>
                                  <div className="text-sm leading-5 text-zinc-100">{entry.content}</div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMemory((previous) => ({
                                      ...previous,
                                      memories: previous.memories.filter((item) => item.id !== entry.id),
                                    }))
                                  }
                                  className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-[#3a3a3a] hover:text-red-300"
                                  title="Delete memory"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-end gap-3">
                        {memorySaved && (
                          <span className="flex items-center gap-1 text-xs text-[#10a37f]">
                            <Check className="h-3.5 w-3.5" />
                            Memory saved
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={saveMemory}
                          disabled={memorySaving || !memoryConfigured}
                          className="flex items-center gap-2 rounded-xl bg-[#10a37f] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0e906f] disabled:cursor-not-allowed disabled:bg-[#3a3a3a] disabled:text-zinc-500"
                        >
                          {memorySaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                          Save memory
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === 'data' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4 rounded-xl border border-[#3a3a3a] bg-[#262626] p-4">
                  <div>
                    <div className="font-semibold text-white">Export chats</div>
                    <div className="text-xs text-zinc-400">Download saved conversations as JSON.</div>
                  </div>
                  <button
                    onClick={handleExportJSON}
                    className="flex items-center gap-2 rounded-lg bg-[#383838] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#444444]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-xl border border-[#3a3a3a] bg-[#262626] p-4">
                  <div>
                    <div className="font-semibold text-white">Export current chat</div>
                    <div className="text-xs text-zinc-400">Download the active conversation as Markdown.</div>
                  </div>
                  <button
                    onClick={onExportChat}
                    className="flex items-center gap-2 rounded-lg bg-[#383838] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#444444]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Markdown
                  </button>
                </div>

                <div className="rounded-xl border border-[#3a3a3a] bg-[#262626] p-4">
                  <div className="font-semibold text-white">History health</div>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-lg bg-[#303030] p-2">
                      <div className="text-base font-semibold text-white">{conversations.length}</div>
                      <div className="text-zinc-500">Total</div>
                    </div>
                    <div className="rounded-lg bg-[#303030] p-2">
                      <div className="text-base font-semibold text-white">
                        {conversations.filter((conversation) => conversation.archived).length}
                      </div>
                      <div className="text-zinc-500">Archived</div>
                    </div>
                    <div className="rounded-lg bg-[#303030] p-2">
                      <div className="text-base font-semibold text-white">
                        {conversations.filter((conversation) => conversation.messages.some((message) => message.attachments?.length)).length}
                      </div>
                      <div className="text-zinc-500">With files</div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-xl border border-red-900/40 bg-[#262626] p-4">
                  <div>
                    <div className="font-semibold text-red-300">Delete all chats</div>
                    <div className="text-xs text-zinc-400">Clear saved conversation history.</div>
                  </div>
                  <button
                    onClick={() => {
                      if (confirm('Delete all saved chats?')) {
                        onClearAllConversations();
                        onClose();
                      }
                    }}
                    className="flex items-center gap-2 rounded-lg bg-red-500/15 px-3 py-2 text-xs font-medium text-red-200 transition hover:bg-red-600 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#333333] bg-[#171717] px-5 py-3">
          {savedFeedback && (
            <span className="flex items-center gap-1 text-xs text-[#10a37f]">
              <Check className="h-3.5 w-3.5" />
              Saved
            </span>
          )}
          <button
            onClick={onClose}
            className="rounded-xl bg-[#2f2f2f] px-4 py-2 text-xs font-medium text-zinc-200 transition hover:bg-[#3a3a3a]"
          >
            Close
          </button>
          <button
            onClick={handleSave}
            className="rounded-xl bg-[#10a37f] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#0e906f]"
          >
            Save changes
          </button>
        </div>
      </div>
    </div>
  );
};

interface TabButtonProps {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}

const TabButton: React.FC<TabButtonProps> = ({ active, icon, label, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
      active ? 'bg-[#2f2f2f] text-white' : 'text-zinc-400 hover:bg-[#262626] hover:text-zinc-200'
    }`}
  >
    {icon}
    <span>{label}</span>
  </button>
);

const EMPTY_MEMORY_STATE: MemoryState = {
  projectName: 'CoThink workspace',
  projectContext: '',
  memories: [],
  updatedAt: 0,
};

const MEMORY_CATEGORIES: MemoryCategory[] = [
  'preference',
  'project',
  'business',
  'writing',
  'coding',
  'other',
];

function normalizeClientMemory(input: any): MemoryState {
  return {
    projectName: typeof input?.projectName === 'string' ? input.projectName : EMPTY_MEMORY_STATE.projectName,
    projectContext: typeof input?.projectContext === 'string' ? input.projectContext : '',
    memories: Array.isArray(input?.memories) ? input.memories : [],
    updatedAt: Number.isFinite(input?.updatedAt) ? Number(input.updatedAt) : 0,
  };
}

function categoryLabel(category: MemoryCategory) {
  return {
    preference: 'Preference',
    project: 'Project',
    business: 'Business',
    writing: 'Writing',
    coding: 'Coding',
    other: 'Other',
  }[category];
}
