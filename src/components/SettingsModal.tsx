'use client';

import React, { useEffect, useState } from 'react';
import { Check, Database, Download, Sliders, Trash2, User, X } from 'lucide-react';
import { Conversation, ModelType, UserSettings } from '../lib/types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  onSaveSettings: (newSettings: UserSettings) => void;
  conversations: Conversation[];
  onClearAllConversations: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  conversations,
  onClearAllConversations,
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'instructions' | 'data'>('general');
  const [formData, setFormData] = useState<UserSettings>(settings);
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    if (isOpen) setFormData(settings);
  }, [isOpen, settings]);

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
      `chatgpt_export_${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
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

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Default model
                  </label>
                  <select
                    value={formData.defaultModel}
                    onChange={(event) =>
                      setFormData({ ...formData, defaultModel: event.target.value as ModelType })
                    }
                    className="w-full rounded-xl border border-[#444444] bg-[#2f2f2f] px-3 py-2 text-sm text-white outline-none transition focus:border-[#666666]"
                  >
                    <option value="instant">Instant</option>
                    <option value="thinking">Thinking</option>
                    <option value="gpt-4o">GPT-4o</option>
                    <option value="gpt-4o-mini">GPT-4o mini</option>
                  </select>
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
                    What should ChatGPT know about you?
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
                    How should ChatGPT respond?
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
