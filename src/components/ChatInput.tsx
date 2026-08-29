'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  ChevronDown,
  FileText,
  ImageIcon,
  Library,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  ShieldCheck,
  Square,
  Wand2,
  X,
} from 'lucide-react';
import { ModelSelector } from './ModelSelector';
import { Attachment, ModelInfo, ModelType } from '../lib/types';

interface ChatInputProps {
  onSendMessage: (
    content: string,
    model: ModelType,
    attachments?: Attachment[],
    mode?: 'chat' | 'image',
    temporary?: boolean
  ) => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  currentModel: ModelType;
  onModelChange: (model: ModelType) => void;
  models: ModelInfo[];
  modelsLoading: boolean;
  modelsError?: string;
  favoriteModels: ModelType[];
  onToggleFavoriteModel: (model: ModelType) => void;
}

const accept = [
  '.pdf',
  '.txt',
  '.md',
  '.markdown',
  '.docx',
  '.csv',
  '.xlsx',
  '.xls',
  '.json',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '.css',
  '.html',
  '.xml',
  '.yaml',
  '.yml',
  '.py',
  '.php',
  '.rb',
  '.go',
  '.rs',
  '.java',
  '.c',
  '.cpp',
  '.sql',
].join(',');

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isStreaming,
  onStopStreaming,
  currentModel,
  onModelChange,
  models,
  modelsLoading,
  modelsError,
  favoriteModels,
  onToggleFavoriteModel,
}) => {
  const [input, setInput] = useState('');
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploadError, setUploadError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [mode, setMode] = useState<'chat' | 'image'>('chat');
  const [temporary, setTemporary] = useState(false);
  const [showPromptLibrary, setShowPromptLibrary] = useState(false);
  const [showToolMenu, setShowToolMenu] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  const hasPendingFiles = attachments.some((attachment) =>
    ['uploading', 'processing'].includes(attachment.status || '')
  );
  const hasFailedOnly =
    attachments.length > 0 && attachments.every((attachment) => attachment.status === 'error');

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

    if (hasPendingFiles || hasFailedOnly) return;
    if (!input.trim() && attachments.length === 0) return;

    const readyAttachments = attachments.filter((attachment) => attachment.status !== 'error');
    onSendMessage(input.trim(), currentModel, readyAttachments, mode, temporary);
    setInput('');
    setAttachments([]);
    setUploadError('');

    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const applyTemplate = (template: string) => {
    setInput(template);
    setMode('chat');
    setShowPromptLibrary(false);
    setShowToolMenu(false);
    requestAnimationFrame(adjustHeight);
    textareaRef.current?.focus();
  };

  const selectTool = (tool: ComposerTool) => {
    if (tool === 'chat') {
      setMode('chat');
      setShowPromptLibrary(false);
    }

    if (tool === 'image') {
      setMode('image');
      setShowPromptLibrary(false);
    }

    if (tool === 'prompts') {
      setMode('chat');
      setShowPromptLibrary(true);
    }

    setShowToolMenu(false);
    textareaRef.current?.focus();
  };

  const recommendModel = () => {
    const recommended = chooseRecommendedModel(models, input, attachments, mode);
    if (recommended) onModelChange(recommended.id);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const uploadFiles = (files: File[]) => {
    if (files.length === 0) return;

    setUploadError('');
    const temporaryAttachments = files.map((file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      mimeType: file.type || 'application/octet-stream',
      status: 'uploading' as const,
      progress: 0,
    }));

    setAttachments((previous) => [...previous, ...temporaryAttachments]);

    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));

    const request = new XMLHttpRequest();
    request.open('POST', '/api/files');

    request.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      const progress = Math.round((event.loaded / event.total) * 100);
      setAttachments((previous) =>
        previous.map((attachment) =>
          temporaryAttachments.some((item) => item.id === attachment.id)
            ? { ...attachment, progress, status: progress >= 100 ? 'processing' : 'uploading' }
            : attachment
        )
      );
    };

    request.onload = () => {
      try {
        const json = JSON.parse(request.responseText || '{}');
        if (request.status < 200 || request.status >= 300) {
          throw new Error(json.error || 'Upload failed.');
        }

        const processed = Array.isArray(json.attachments) ? json.attachments : [];
        setAttachments((previous) => {
          const remaining = previous.filter(
            (attachment) => !temporaryAttachments.some((item) => item.id === attachment.id)
          );
          return [...remaining, ...processed];
        });
      } catch (error: any) {
        setUploadError(error?.message || 'Upload failed.');
        setAttachments((previous) =>
          previous.map((attachment) =>
            temporaryAttachments.some((item) => item.id === attachment.id)
              ? { ...attachment, status: 'error', error: error?.message || 'Upload failed.' }
              : attachment
          )
        );
      }
    };

    request.onerror = () => {
      setUploadError('Network error while uploading files.');
      setAttachments((previous) =>
        previous.map((attachment) =>
          temporaryAttachments.some((item) => item.id === attachment.id)
            ? { ...attachment, status: 'error', error: 'Network upload error.' }
            : attachment
        )
      );
    };

    request.send(formData);
    setShowAttachMenu(false);
  };

  const handleFileInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    uploadFiles(Array.from(event.target.files || []));
    event.target.value = '';
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    uploadFiles(Array.from(event.dataTransfer.files || []));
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
    <div
      className="w-full px-3 pb-3 sm:px-4 sm:pb-4"
      onDragEnter={(event) => {
        event.preventDefault();
        setDragActive(true);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node)) return;
        setDragActive(false);
      }}
      onDrop={handleDrop}
    >
      <div className="mx-auto w-full max-w-3xl">
        {attachments.length > 0 && (
          <div className="mb-2 grid gap-2 px-1 sm:grid-cols-2">
            {attachments.map((attachment) => (
              <AttachmentCard
                key={attachment.id}
                attachment={attachment}
                onRemove={() =>
                  setAttachments((previous) =>
                    previous.filter((item) => item.id !== attachment.id)
                  )
                }
              />
            ))}
          </div>
        )}

        {uploadError && <div className="mb-2 px-1 text-xs text-red-300">{uploadError}</div>}

        <div
          className={`relative rounded-[26px] border bg-[#2f2f2f] p-2 shadow-[0_2px_16px_rgba(0,0,0,0.2)] transition focus-within:border-[#666666] ${
            dragActive ? 'border-[#10a37f] ring-2 ring-[#10a37f]/20' : 'border-[#444444]'
          }`}
        >
          {dragActive && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-[26px] bg-[#212121]/90 text-sm font-medium text-[#88e0c5]">
              Drop files to upload
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={accept}
            onChange={handleFileInput}
            className="hidden"
          />

          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowToolMenu((value) => !value)}
                className="flex items-center gap-2 rounded-full border border-[#454545] bg-[#262626] px-3 py-1.5 text-xs font-medium text-zinc-100 transition hover:border-[#5a5a5a] hover:bg-[#343434]"
                aria-expanded={showToolMenu}
                aria-haspopup="menu"
              >
                <ActiveToolIcon mode={mode} promptLibraryOpen={showPromptLibrary} />
                {showPromptLibrary ? 'Prompt library' : mode === 'image' ? 'Image generation' : 'Chat'}
                <ChevronDown className={`h-3.5 w-3.5 text-zinc-400 transition ${showToolMenu ? 'rotate-180' : ''}`} />
              </button>

              {showToolMenu && (
                <div className="animate-pop absolute left-0 top-9 z-50 w-64 rounded-2xl border border-[#454545] bg-[#202020] p-2 shadow-2xl" role="menu">
                  {COMPOSER_TOOLS.map((tool) => {
                    const selected =
                      tool.id === 'prompts'
                        ? showPromptLibrary
                        : !showPromptLibrary && mode === tool.id;

                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => selectTool(tool.id)}
                        className={`flex w-full items-start gap-3 rounded-xl px-3 py-2 text-left transition ${
                          selected ? 'bg-[#343434] text-white' : 'text-zinc-300 hover:bg-[#303030] hover:text-white'
                        }`}
                        role="menuitem"
                      >
                        <tool.icon className={`mt-0.5 h-4 w-4 ${tool.id === 'image' ? 'text-[#88e0c5]' : 'text-zinc-400'}`} />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">{tool.label}</span>
                          <span className="mt-0.5 block text-xs leading-4 text-zinc-500">{tool.description}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setTemporary((value) => !value)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                temporary ? 'bg-blue-500/20 text-blue-100' : 'text-zinc-400 hover:bg-[#3a3a3a] hover:text-zinc-200'
              }`}
              title="Temporary chats stay in this session and are not saved to browser history."
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Temporary
            </button>
          </div>

          {showPromptLibrary && (
            <div className="animate-pop mb-2 grid gap-2 rounded-2xl border border-[#444444] bg-[#242424] p-2 sm:grid-cols-2">
              {PROMPT_TEMPLATES.map((template) => (
                <button
                  key={template.title}
                  type="button"
                  onClick={() => applyTemplate(template.prompt)}
                  className="rounded-xl border border-[#3a3a3a] bg-[#2b2b2b] p-3 text-left transition hover:border-[#555555] hover:bg-[#333333]"
                >
                  <span className="block text-xs font-semibold text-zinc-100">{template.title}</span>
                  <span className="mt-1 block text-[11px] leading-4 text-zinc-500">{template.description}</span>
                </button>
              ))}
            </div>
          )}

          <div className="flex items-end gap-2">
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowAttachMenu((value) => !value)}
                className="mb-0.5 rounded-full p-2 text-zinc-300 transition hover:bg-[#424242] hover:text-white"
                title="Attach files"
              >
                <Plus className="h-5 w-5" />
              </button>

              {showAttachMenu && (
                <div className="animate-pop absolute bottom-12 left-0 z-50 w-64 rounded-2xl border border-[#454545] bg-[#202020] p-2 shadow-2xl">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-zinc-100 transition hover:bg-[#303030]"
                  >
                    <Paperclip className="h-4 w-4 text-zinc-300" />
                    <span>
                      <span className="block font-medium">Attach files</span>
                      <span className="block text-xs text-zinc-400">PDF, DOCX, sheets, images, code</span>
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
              placeholder={mode === 'image' ? 'Describe the image you want CoThink to create' : 'Message CoThink'}
              rows={1}
              className="min-h-[40px] flex-1 resize-none bg-transparent py-2 text-[15px] leading-6 text-zinc-100 outline-none placeholder:text-zinc-500"
            />

            <div className="mb-0.5 flex shrink-0 items-center gap-1.5">
              <ModelSelector
                models={models}
                selectedModel={currentModel}
                onSelectModel={onModelChange}
                loading={modelsLoading}
                error={modelsError}
                imageMode={mode === 'image'}
                favoriteModels={favoriteModels}
                onToggleFavoriteModel={onToggleFavoriteModel}
              />

              <button
                type="button"
                onClick={recommendModel}
                className="hidden rounded-full p-2 text-zinc-300 transition hover:bg-[#424242] hover:text-white sm:block"
                title="Recommend a model for this message"
              >
                <Wand2 className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={toggleVoiceDictation}
                className={`hidden rounded-full p-2 transition sm:block ${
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
                  disabled={
                    hasPendingFiles || hasFailedOnly || (!input.trim() && attachments.length === 0)
                  }
                  className={`rounded-full p-2 transition ${
                    !hasPendingFiles && !hasFailedOnly && (input.trim() || attachments.length > 0)
                      ? 'bg-white text-black hover:bg-zinc-200'
                      : 'bg-[#4a4a4a] text-zinc-500'
                  }`}
                  title="Send message"
                >
                  {hasPendingFiles ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4 stroke-[2.5]" />}
                </button>
              )}
            </div>
          </div>
        </div>

        <p className="mt-2 text-center text-[11px] text-zinc-500">
          {temporary ? 'Temporary chat: not saved to browser history. ' : ''}
          {estimateTokens(input, attachments).toLocaleString()} est. tokens · CoThink can make mistakes.
        </p>
      </div>
    </div>
  );
};

function AttachmentCard({ attachment, onRemove }: { attachment: Attachment; onRemove: () => void }) {
  const status = attachment.status || 'ready';
  const failed = status === 'error';
  const processing = status === 'uploading' || status === 'processing';

  return (
    <div
      className={`animate-rise flex min-w-0 items-center gap-3 rounded-xl border bg-[#262626] px-3 py-2 text-xs ${
        failed ? 'border-red-900/50 text-red-200' : 'border-[#444444] text-zinc-200'
      }`}
    >
      {attachment.previewUrl ? (
        <img
          src={attachment.previewUrl}
          alt=""
          className="h-10 w-10 shrink-0 rounded-lg object-cover"
        />
      ) : (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#303030] text-zinc-400">
          {failed ? <AlertCircle className="h-4 w-4 text-red-300" /> : <FileText className="h-4 w-4" />}
        </span>
      )}

      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{attachment.name}</span>
        <span className="block truncate text-zinc-500">
          {failed ? attachment.error : `${formatBytes(attachment.size)} · ${status}`}
        </span>
        {processing && (
          <span className="mt-1 block h-1 overflow-hidden rounded-full bg-[#3a3a3a]">
            <span
              className="block h-full rounded-full bg-[#10a37f] transition-all"
              style={{ width: `${attachment.progress || (status === 'processing' ? 100 : 12)}%` }}
            />
          </span>
        )}
      </span>

      <button
        onClick={onRemove}
        className="rounded-md p-1 text-zinc-500 transition hover:bg-[#333333] hover:text-white"
        title="Remove file"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

type ComposerTool = 'chat' | 'image' | 'prompts';

const COMPOSER_TOOLS = [
  {
    id: 'chat' as const,
    label: 'Chat',
    description: 'Ask, analyze, code, write, and reason with the selected model.',
    icon: MessageSquare,
  },
  {
    id: 'image' as const,
    label: 'Image generation',
    description: 'Create images from a prompt using an image-capable provider model.',
    icon: ImageIcon,
  },
  {
    id: 'prompts' as const,
    label: 'Prompt library',
    description: 'Start from polished prompts for research, coding, strategy, and writing.',
    icon: Library,
  },
] satisfies Array<{
  id: ComposerTool;
  label: string;
  description: string;
  icon: React.ElementType;
}>;

function ActiveToolIcon({
  mode,
  promptLibraryOpen,
}: {
  mode: 'chat' | 'image';
  promptLibraryOpen: boolean;
}) {
  if (promptLibraryOpen) return <Library className="h-3.5 w-3.5 text-zinc-300" />;
  if (mode === 'image') return <ImageIcon className="h-3.5 w-3.5 text-[#88e0c5]" />;
  return <MessageSquare className="h-3.5 w-3.5 text-zinc-300" />;
}

const PROMPT_TEMPLATES = [
  {
    title: 'Deep research brief',
    description: 'A sourced, decision-ready research prompt.',
    prompt:
      'Research this deeply and create a decision-ready brief. Include key facts, tradeoffs, risks, source-quality notes, and the best next action: ',
  },
  {
    title: 'Code review',
    description: 'Find bugs, security issues, and cleanup opportunities.',
    prompt:
      'Act as a senior engineer. Review this code for bugs, edge cases, performance issues, security risks, and UX problems. Give exact fixes first, then explain: ',
  },
  {
    title: 'Business plan',
    description: 'Turns an idea into an execution plan.',
    prompt:
      'Turn this idea into a practical business plan with target customer, offer, pricing, acquisition, operations, risks, and a 7-day action plan: ',
  },
  {
    title: 'Upload analysis',
    description: 'Uses attached files as the source of truth.',
    prompt:
      'Analyze the attached file(s). Summarize the important points, identify issues, and answer using only the uploaded material unless I ask otherwise.',
  },
];

function estimateTokens(input: string, attachments: Attachment[]) {
  const attachmentChars = attachments.reduce((sum, attachment) => {
    const chunks = attachment.chunks?.join(' ') || attachment.extractedText || '';
    return sum + Math.min(chunks.length, 12000);
  }, 0);

  return Math.max(1, Math.ceil((input.length + attachmentChars) / 4));
}

function chooseRecommendedModel(
  models: ModelInfo[],
  input: string,
  attachments: Attachment[],
  mode: 'chat' | 'image'
) {
  if (mode === 'image') return models.find((model) => model.capabilities.includes('image'));

  const needsVision = attachments.some((attachment) => attachment.imageDataUrl);
  const longContext = estimateTokens(input, attachments) > 24000;
  const coding = /\b(code|bug|debug|typescript|react|api|sql|function)\b/i.test(input);

  const candidates = models.filter((model) => model.capabilities.includes('text'));
  if (needsVision) {
    const vision = candidates.find((model) => model.capabilities.includes('vision') && /gpt-4o|gemini|claude/i.test(model.apiModelId));
    if (vision) return vision;
  }
  if (longContext) {
    return candidates
      .filter((model) => (model.contextLength || 0) >= 128000)
      .sort((a, b) => (b.contextLength || 0) - (a.contextLength || 0))[0];
  }
  if (coding) {
    return candidates.find((model) => /qwen.*coder|claude|gpt-4.1|deepseek/i.test(model.apiModelId)) || candidates[0];
  }

  return candidates.find((model) => /gpt-4o-mini|gemini.*flash|claude.*haiku/i.test(model.apiModelId)) || candidates[0];
}
