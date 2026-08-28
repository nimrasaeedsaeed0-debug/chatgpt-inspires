'use client';

import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  ChevronDown,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  Square,
  X,
} from 'lucide-react';
import { Attachment, ModelType } from '../lib/types';

interface ChatInputProps {
  onSendMessage: (content: string, model: ModelType, attachments?: Attachment[]) => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  currentModel: ModelType;
  onModelChange: (model: ModelType) => void;
}

const modelLabels: Record<ModelType, { label: string; desc: string }> = {
  instant: { label: 'Instant', desc: 'Fast everyday responses' },
  thinking: { label: 'Thinking', desc: 'More careful, detailed responses' },
  'gpt-4o': { label: 'GPT-4o', desc: 'Higher quality general model' },
  'gpt-4o-mini': { label: 'GPT-4o mini', desc: 'Fast and cost efficient' },
};

const textFileExtensions = [
  '.txt',
  '.md',
  '.json',
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '.css',
  '.html',
  '.csv',
  '.xml',
  '.yaml',
  '.yml',
];

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isStreaming,
  onStopStreaming,
  currentModel,
  onModelChange,
}) => {
  const [input, setInput] = useState('');
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [showModelMenu, setShowModelMenu] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploadError, setUploadError] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  const adjustHeight = () => {
    const element = textareaRef.current;
    if (!element) return;

    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 180)}px`;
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
    setUploadError('');

    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    setUploadError('');

    files.forEach((file) => {
      if (!isSupportedTextFile(file)) {
        setUploadError('Only text, code, markdown, JSON, CSV, and HTML files are supported.');
        return;
      }

      const reader = new FileReader();

      reader.onload = (readerEvent) => {
        const rawContent = String(readerEvent.target?.result || '');
        const content =
          rawContent.length > 12000
            ? `${rawContent.slice(0, 12000)}\n\n[File truncated to the first 12,000 characters.]`
            : rawContent;

        setAttachments((previous) => [
          ...previous,
          {
            id: Math.random().toString(36).slice(2, 10),
            name: file.name,
            size: file.size,
            type: file.type || 'text/plain',
            content,
          },
        ]);
      };

      reader.onerror = () => setUploadError(`Could not read ${file.name}.`);
      reader.readAsText(file);
    });

    event.target.value = '';
    setShowAttachMenu(false);
  };

  const toggleVoiceDictation = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setUploadError('Voice dictation is not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsRecording(true);
    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .slice(event.resultIndex)
        .map((result: any) => result[0]?.transcript || '')
        .join(' ')
        .trim();

      if (transcript) {
        setInput((previous) => `${previous}${previous ? ' ' : ''}${transcript}`);
        requestAnimationFrame(adjustHeight);
      }
    };
    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => setIsRecording(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  return (
    <div className="w-full px-3 pb-3 sm:px-4 sm:pb-4">
      <div className="mx-auto w-full max-w-3xl">
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2 px-1">
            {attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="flex max-w-full items-center gap-2 rounded-xl border border-[#454545] bg-[#2a2a2a] px-3 py-1.5 text-xs text-zinc-200"
              >
                <Paperclip className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                <span className="truncate">{attachment.name}</span>
                <button
                  onClick={() =>
                    setAttachments((previous) =>
                      previous.filter((item) => item.id !== attachment.id)
                    )
                  }
                  className="rounded p-0.5 text-zinc-500 hover:bg-[#3a3a3a] hover:text-zinc-100"
                  title="Remove attachment"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {uploadError && <div className="mb-2 px-1 text-xs text-red-300">{uploadError}</div>}

        <div className="relative rounded-[26px] border border-[#444444] bg-[#2f2f2f] p-2 shadow-[0_2px_16px_rgba(0,0,0,0.2)] transition focus-within:border-[#666666]">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={textFileExtensions.join(',')}
            onChange={handleFileUpload}
            className="hidden"
          />

          <div className="flex items-end gap-2">
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowAttachMenu((value) => !value);
                  setShowModelMenu(false);
                }}
                className="mb-0.5 rounded-full p-2 text-zinc-300 transition hover:bg-[#424242] hover:text-white"
                title="Attach text file"
              >
                <Plus className="h-5 w-5" />
              </button>

              {showAttachMenu && (
                <div className="absolute bottom-12 left-0 z-50 w-60 rounded-2xl border border-[#454545] bg-[#2a2a2a] p-2 shadow-2xl">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-zinc-100 transition hover:bg-[#383838]"
                  >
                    <Paperclip className="h-4 w-4 text-zinc-300" />
                    <span>
                      <span className="block font-medium">Attach text file</span>
                      <span className="block text-xs text-zinc-400">Code, markdown, JSON, CSV</span>
                    </span>
                  </button>
                </div>
              )}
            </div>

            <textarea
              ref={textareaRef}
              value={input}
              onChange={(event) => {
                setInput(event.target.value);
                adjustHeight();
              }}
              onKeyDown={handleKeyDown}
              placeholder="Message ChatGPT"
              rows={1}
              className="min-h-[40px] flex-1 resize-none bg-transparent py-2 text-[15px] leading-6 text-zinc-100 outline-none placeholder:text-zinc-500"
            />

            <div className="mb-0.5 flex shrink-0 items-center gap-1.5">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowModelMenu((value) => !value);
                    setShowAttachMenu(false);
                  }}
                  className="hidden items-center gap-1 rounded-full border border-[#484848] bg-[#383838] px-2.5 py-1.5 text-xs text-zinc-200 transition hover:bg-[#424242] sm:flex"
                >
                  <span>{modelLabels[currentModel].label}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                </button>

                {showModelMenu && (
                  <div className="absolute bottom-11 right-0 z-50 w-64 rounded-2xl border border-[#454545] bg-[#2a2a2a] p-1.5 shadow-2xl">
                    {(Object.keys(modelLabels) as ModelType[]).map((key) => {
                      const item = modelLabels[key];
                      const selected = currentModel === key;

                      return (
                        <button
                          key={key}
                          onClick={() => {
                            onModelChange(key);
                            setShowModelMenu(false);
                          }}
                          className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition ${
                            selected ? 'bg-[#383838] text-white' : 'text-zinc-300 hover:bg-[#333333]'
                          }`}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold">{item.label}</span>
                            <span className="mt-0.5 block text-zinc-400">{item.desc}</span>
                          </span>
                          {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#10a37f]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={toggleVoiceDictation}
                className={`rounded-full p-2 transition ${
                  isRecording
                    ? 'bg-red-500/15 text-red-300'
                    : 'text-zinc-300 hover:bg-[#424242] hover:text-white'
                }`}
                title={isRecording ? 'Stop dictation' : 'Dictate with voice'}
              >
                {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>

              {isStreaming ? (
                <button
                  type="button"
                  onClick={onStopStreaming}
                  className="rounded-full bg-white p-2 text-black transition hover:bg-zinc-200"
                  title="Stop generating"
                >
                  <Square className="h-4 w-4 fill-black" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!input.trim() && attachments.length === 0}
                  className={`rounded-full p-2 transition ${
                    input.trim() || attachments.length > 0
                      ? 'bg-white text-black hover:bg-zinc-200'
                      : 'bg-[#4a4a4a] text-zinc-500'
                  }`}
                  title="Send message"
                >
                  <ArrowUp className="h-4 w-4 stroke-[2.5]" />
                </button>
              )}
            </div>
          </div>
        </div>

        <p className="mt-2 text-center text-[11px] text-zinc-500">
          ChatGPT can make mistakes. Check important info.
        </p>
      </div>
    </div>
  );
};

function isSupportedTextFile(file: File) {
  const name = file.name.toLowerCase();
  return (
    file.type.startsWith('text/') ||
    textFileExtensions.some((extension) => name.endsWith(extension))
  );
}
