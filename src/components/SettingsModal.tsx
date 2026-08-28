'use client';

import React, { useState } from 'react';
import {
  X,
  User,
  Key,
  Sliders,
  Database,
  Download,
  Trash2,
  Check,
  Sparkles,
} from 'lucide-react';
import { Conversation, UserSettings } from '../lib/types';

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
  const [activeTab, setActiveTab] = useState<'general' | 'api' | 'instructions' | 'data'>('general');
  const [formData, setFormData] = useState<UserSettings>({ ...settings });
  const [savedFeedback, setSavedFeedback] = useState(false);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveSettings(formData);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(conversations, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `chatgpt_export_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in select-none">
      <div className="bg-[#171717] border border-[#2f2f2f] w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[520px]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a2a2a]">
          <h2 className="text-base font-semibold text-white">Settings</h2>
          <button
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-[#252525]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Tabs Sidebar */}
          <div className="w-48 bg-[#121212] border-r border-[#262626] p-2 space-y-1">
            <button
              onClick={() => setActiveTab('general')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition text-left ${
                activeTab === 'general' ? 'bg-[#252525] text-white' : 'text-zinc-400 hover:bg-[#1a1a1a] hover:text-zinc-200'
              }`}
            >
              <User className="w-4 h-4" />
              <span>General</span>
            </button>

            <button
              onClick={() => setActiveTab('api')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition text-left ${
                activeTab === 'api' ? 'bg-[#252525] text-white' : 'text-zinc-400 hover:bg-[#1a1a1a] hover:text-zinc-200'
              }`}
            >
              <Key className="w-4 h-4 text-emerald-400" />
              <span>API & Models</span>
            </button>

            <button
              onClick={() => setActiveTab('instructions')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition text-left ${
                activeTab === 'instructions' ? 'bg-[#252525] text-white' : 'text-zinc-400 hover:bg-[#1a1a1a] hover:text-zinc-200'
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>Custom Instructions</span>
            </button>

            <button
              onClick={() => setActiveTab('data')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition text-left ${
                activeTab === 'data' ? 'bg-[#252525] text-white' : 'text-zinc-400 hover:bg-[#1a1a1a] hover:text-zinc-200'
              }`}
            >
              <Database className="w-4 h-4" />
              <span>Data Controls</span>
            </button>
          </div>

          {/* Content Area */}
          <div className="flex-1 p-6 overflow-y-auto space-y-6 text-sm text-zinc-200">
            {/* General Tab */}
            {activeTab === 'general' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Display Name</label>
                  <input
                    type="text"
                    value={formData.userName}
                    onChange={(e) => setFormData({ ...formData, userName: e.target.value })}
                    className="w-full bg-[#212121] border border-[#333333] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Plan Tier</label>
                  <select
                    value={formData.userTier}
                    onChange={(e) => setFormData({ ...formData, userTier: e.target.value })}
                    className="w-full bg-[#212121] border border-[#333333] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Plus">Plus ($20/mo)</option>
                    <option value="Team">Team</option>
                    <option value="Enterprise">Enterprise</option>
                    <option value="Free">Free</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Theme</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, theme: 'dark' })}
                      className={`p-2.5 rounded-xl border text-xs font-medium transition ${
                        formData.theme === 'dark'
                          ? 'border-emerald-500 bg-[#252525] text-white'
                          : 'border-[#333333] bg-[#1a1a1a] text-zinc-400'
                      }`}
                    >
                      🌙 Dark (OLED / Pitch Black)
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, theme: 'system' })}
                      className={`p-2.5 rounded-xl border text-xs font-medium transition ${
                        formData.theme === 'system'
                          ? 'border-emerald-500 bg-[#252525] text-white'
                          : 'border-[#333333] bg-[#1a1a1a] text-zinc-400'
                      }`}
                    >
                      💻 System Default
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* API & Models Tab */}
            {activeTab === 'api' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Provider Engine</label>
                  <select
                    value={formData.apiProvider}
                    onChange={(e) => setFormData({ ...formData, apiProvider: e.target.value as any })}
                    className="w-full bg-[#212121] border border-[#333333] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="mock">⚡ Built-in Intelligent Simulator (No Key Needed)</option>
                    <option value="openai">OpenAI Official API (GPT-4o, o1-mini)</option>
                    <option value="gemini">Google Gemini API (Gemini 1.5 Flash)</option>
                    <option value="custom">Custom Compatible Endpoint (Ollama / LocalAI)</option>
                  </select>
                </div>

                {formData.apiProvider === 'openai' && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1">OpenAI API Key</label>
                    <input
                      type="password"
                      placeholder="sk-proj-..."
                      value={formData.apiKey}
                      onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                      className="w-full bg-[#212121] border border-[#333333] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                    <span className="text-[11px] text-zinc-500 mt-1 block">
                      Keys are stored in this browser's localStorage. Use a restricted test key only.
                    </span>
                  </div>
                )}

                {formData.apiProvider === 'gemini' && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1">Gemini API Key</label>
                    <input
                      type="password"
                      placeholder="AIzaSy..."
                      value={formData.geminiApiKey}
                      onChange={(e) => setFormData({ ...formData, geminiApiKey: e.target.value })}
                      className="w-full bg-[#212121] border border-[#333333] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                )}

                {formData.apiProvider === 'custom' && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1">Custom Base URL</label>
                    <input
                      type="text"
                      placeholder="http://localhost:11434/v1"
                      value={formData.customBaseUrl}
                      onChange={(e) => setFormData({ ...formData, customBaseUrl: e.target.value })}
                      className="w-full bg-[#212121] border border-[#333333] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Custom Instructions */}
            {activeTab === 'instructions' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    What would you like ChatGPT to know about you to provide better responses?
                  </label>
                  <textarea
                    rows={3}
                    value={formData.customInstructions?.aboutUser || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        customInstructions: {
                          ...formData.customInstructions,
                          aboutUser: e.target.value,
                        },
                      })
                    }
                    className="w-full bg-[#212121] border border-[#333333] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    How would you like ChatGPT to respond?
                  </label>
                  <textarea
                    rows={3}
                    value={formData.customInstructions?.responseStyle || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        customInstructions: {
                          ...formData.customInstructions,
                          responseStyle: e.target.value,
                        },
                      })
                    }
                    className="w-full bg-[#212121] border border-[#333333] rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 leading-relaxed"
                  />
                </div>
              </div>
            )}

            {/* Data Controls */}
            {activeTab === 'data' && (
              <div className="space-y-4">
                <div className="p-4 bg-[#1e1e1e] border border-[#2c2c2c] rounded-xl flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sm text-white">Export Data</div>
                    <div className="text-xs text-zinc-400">Download all conversations as a JSON file.</div>
                  </div>
                  <button
                    onClick={handleExportJSON}
                    className="flex items-center gap-2 px-3 py-2 bg-[#2a2a2a] hover:bg-[#383838] text-white rounded-lg text-xs font-medium transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export</span>
                  </button>
                </div>

                <div className="p-4 bg-[#1e1e1e] border border-rose-900/30 rounded-xl flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sm text-rose-400">Delete all chats</div>
                    <div className="text-xs text-zinc-400">Permanently clear conversation history.</div>
                  </div>
                  <button
                    onClick={() => {
                      if (confirm('Are you sure you want to delete all chat history?')) {
                        onClearAllConversations();
                        onClose();
                      }
                    }}
                    className="flex items-center gap-2 px-3 py-2 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white rounded-lg text-xs font-medium transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear All</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-3 border-t border-[#2a2a2a] bg-[#141414]">
          {savedFeedback && (
            <span className="text-xs text-emerald-400 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Settings saved!
            </span>
          )}
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#252525] hover:bg-[#303030] text-zinc-300 rounded-xl text-xs font-medium transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-md transition"
          >
            Save changes
          </button>
        </div>
      </div>
    </div>
  );
};
