'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Mic,
  MicOff,
  ArrowUp,
  Square,
  Globe,
  Brain,
  FileCode,
  Image as ImageIcon,
  Paperclip,
  ChevronDown,
  Check,
  Radio,
  Sparkles,
  AudioWaveform,
} from 'lucide-react';
import { Attachment, ModelType } from '../lib/types';

interface ChatInputProps {
  onSendMessage: (content: string, model: ModelType, attachments?: Attachment[]) => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  currentModel: ModelType;
  onModelChange: (model: ModelType) => void;
  onOpenVoiceMode: () => void;
  initialValue?: string;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isStreaming,
  onStopStreaming,
  currentModel,
  onModelChange,
  onOpenVoiceMode,
  initialValue = '',
}) => {
  const [input, setInput] = useState(initialValue);
  const [showToolsMenu, setShowToolsMenu] = useState(false);
  const [showModelMenu, setShowModelMenu] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (initialValue) {
      setInput(initialValue);
      adjustHeight();
    }
  }, [initialValue]);

  // Adjust textarea height dynamically
  const adjustHeight = () => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = () => {
    if (isStreaming) {
      onStopStreaming();
      return;
    }

    if (!input.trim() && attachments.length === 0) return;

    onSendMessage(input.trim(), currentModel, attachments);
    setInput('');
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  // Voice dictation using Web Speech Recognition
  const toggleVoiceDictation = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInput((prev) => (prev ? prev + ' ' + transcript : transcript));
        adjustHeight();
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error(err);
      setIsRecording(false);
    }
  };

  // Handle file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const newAttachment: Attachment = {
        id: Math.random().toString(36).substring(2, 9),
        name: file.name,
        size: file.size,
        type: file.type,
      };

      if (file.type.startsWith('text/') || file.name.endsWith('.md') || file.name.endsWith('.js') || file.name.endsWith('.ts') || file.name.endsWith('.json')) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          newAttachment.content = ev.target?.result as string;
          setAttachments((prev) => [...prev, newAttachment]);
        };
        reader.readAsText(file);
      } else {
        setAttachments((prev) => [...prev, newAttachment]);
      }
    });

    setShowToolsMenu(false);
  };

  const modelLabels: Record<ModelType, { label: string; desc: string; icon: string }> = {
    instant: { label: 'Instant', desc: 'Fast, concise answers for everyday tasks', icon: '⚡' },
    thinking: { label: 'Thinking', desc: 'Deep multi-step reasoning & math (o1/o3-mini style)', icon: '🧠' },
    'gpt-4o': { label: 'GPT-4o', desc: 'OpenAI flagship multimodal intelligence', icon: '✨' },
    'gpt-4o-mini': { label: 'GPT-4o mini', desc: 'High speed and lightweight efficiency', icon: '🚀' },
    browsing: { label: 'Web Browsing', desc: 'Searches real-time web sources', icon: '🌐' },
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 pb-4">
      {/* Attached Files Preview */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2 px-1">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex items-center gap-2 bg-[#212121] border border-[#383838] px-3 py-1.5 rounded-lg text-xs text-zinc-200"
            >
              <Paperclip className="w-3.5 h-3.5 text-zinc-400" />
              <span className="truncate max-w-[150px]">{att.name}</span>
              <button
                onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                className="text-zinc-500 hover:text-zinc-300 ml-1"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Main Input Container matching Screenshot */}
      <div className="relative bg-[#212121] border border-[#2f2f2f] hover:border-[#424242] focus-within:border-zinc-500 rounded-3xl p-2.5 transition-all shadow-lg">
        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          multiple
          className="hidden"
        />

        <div className="flex items-end gap-2">
          {/* Plus / Tools Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowToolsMenu(!showToolsMenu);
                setShowModelMenu(false);
              }}
              className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-[#2f2f2f] rounded-full transition mb-0.5"
              title="Attach & tools"
            >
              <Plus className="w-5 h-5" />
            </button>

            {/* Tools Popup Menu */}
            {showToolsMenu && (
              <div className="absolute bottom-12 left-0 w-64 bg-[#1e1e1e] border border-[#333333] rounded-2xl p-2 shadow-2xl z-50 animate-in fade-in slide-in-from-bottom-2">
                <div className="text-[11px] font-semibold text-zinc-500 px-3 py-1 uppercase tracking-wider">
                  Features & Tools
                </div>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center gap-3 px-3 py-2 text-xs text-zinc-200 hover:bg-[#2c2c2c] rounded-xl transition text-left"
                >
                  <Paperclip className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="font-medium">Attach File / Document</div>
                    <div className="text-[10px] text-zinc-400">PDF, TXT, MD, Code</div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    onModelChange('browsing');
                    setShowToolsMenu(false);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-xs text-zinc-200 hover:bg-[#2c2c2c] rounded-xl transition text-left"
                >
                  <Globe className="w-4 h-4 text-blue-400" />
                  <div>
                    <div className="font-medium">Search the Web</div>
                    <div className="text-[10px] text-zinc-400">Real-time internet data</div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    onModelChange('thinking');
                    setShowToolsMenu(false);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-xs text-zinc-200 hover:bg-[#2c2c2c] rounded-xl transition text-left"
                >
                  <Brain className="w-4 h-4 text-purple-400" />
                  <div>
                    <div className="font-medium">Deep Reason / Think</div>
                    <div className="text-[10px] text-zinc-400">Detailed logic breakdown</div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    setShowToolsMenu(false);
                    setInput((prev) => `[Canvas Mode] ` + prev);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 text-xs text-zinc-200 hover:bg-[#2c2c2c] rounded-xl transition text-left"
                >
                  <FileCode className="w-4 h-4 text-amber-400" />
                  <div>
                    <div className="font-medium">Open in Canvas</div>
                    <div className="text-[10px] text-zinc-400">Side-by-side editing</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Text Area */}
          <div className="flex-1 min-w-0">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                adjustHeight();
              }}
              onKeyDown={handleKeyDown}
              placeholder="Ask ChatGPT"
              rows={1}
              className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none resize-none max-h-[200px] py-2 leading-relaxed"
            />
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 mb-0.5">
            {/* Model Selector Dropdown matching "Instant v" in screenshot */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowModelMenu(!showModelMenu);
                  setShowToolsMenu(false);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-zinc-300 hover:text-white bg-[#2a2a2a] hover:bg-[#333333] border border-[#383838] rounded-full transition"
              >
                <span>{modelLabels[currentModel].label}</span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>

              {/* Model Menu Dropdown */}
              {showModelMenu && (
                <div className="absolute bottom-11 right-0 w-64 bg-[#1e1e1e] border border-[#333333] rounded-2xl p-1.5 shadow-2xl z-50 animate-in fade-in">
                  {(Object.keys(modelLabels) as ModelType[]).map((key) => {
                    const item = modelLabels[key];
                    const isSelected = currentModel === key;
                    return (
                      <button
                        key={key}
                        onClick={() => {
                          onModelChange(key);
                          setShowModelMenu(false);
                        }}
                        className={`w-full flex items-start gap-2.5 px-3 py-2 text-left rounded-xl text-xs transition ${
                          isSelected ? 'bg-[#2c2c2c] text-white' : 'text-zinc-300 hover:bg-[#262626]'
                        }`}
                      >
                        <span className="text-sm">{item.icon}</span>
                        <div className="flex-1">
                          <div className="font-semibold flex items-center justify-between">
                            <span>{item.label}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                          </div>
                          <div className="text-[10px] text-zinc-400 leading-tight mt-0.5">
                            {item.desc}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mic Dictation Button */}
            <button
              type="button"
              onClick={toggleVoiceDictation}
              className={`p-2 rounded-full transition ${
                isRecording
                  ? 'bg-rose-500/20 text-rose-400 animate-pulse'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-[#2f2f2f]'
              }`}
              title={isRecording ? 'Stop voice recording' : 'Dictate with voice'}
            >
              {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            {/* Orange Interactive Voice Mode Waveform Button matching screenshot */}
            <button
              type="button"
              onClick={onOpenVoiceMode}
              className="p-2 bg-[#ea580c] hover:bg-[#c2410c] text-white rounded-full transition shadow-md flex items-center justify-center group"
              title="Start Voice Mode"
            >
              <div className="flex items-center gap-0.5 h-4 px-0.5">
                <span className="w-0.5 h-2 bg-white rounded-full group-hover:h-3.5 transition-all duration-200"></span>
                <span className="w-0.5 h-3.5 bg-white rounded-full group-hover:h-2 transition-all duration-200"></span>
                <span className="w-0.5 h-2.5 bg-white rounded-full group-hover:h-4 transition-all duration-200"></span>
                <span className="w-0.5 h-1.5 bg-white rounded-full group-hover:h-3 transition-all duration-200"></span>
              </div>
            </button>

            {/* Send / Stop Button */}
            {isStreaming ? (
              <button
                type="button"
                onClick={onStopStreaming}
                className="p-2 bg-white text-black hover:bg-zinc-200 rounded-full transition shadow-md"
                title="Stop generating"
              >
                <Square className="w-4 h-4 fill-black" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!input.trim() && attachments.length === 0}
                className={`p-2 rounded-full transition ${
                  input.trim() || attachments.length > 0
                    ? 'bg-white text-black hover:bg-zinc-200 shadow-md cursor-pointer'
                    : 'bg-[#2f2f2f] text-zinc-500 cursor-not-allowed'
                }`}
                title="Send message"
              >
                <ArrowUp className="w-4 h-4 stroke-[2.5]" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="text-center mt-2">
        <span className="text-[11px] text-zinc-500">
          ChatGPT can make mistakes. Check important info.
        </span>
      </div>
    </div>
  );
};
