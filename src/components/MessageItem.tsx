'use client';

import React, { useState } from 'react';
import { Check, Copy, Paperclip, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { Message } from '../lib/types';

interface MessageItemProps {
  message: Message;
  onRegenerate?: () => void;
}

type ContentPart =
  | { type: 'text'; content: string }
  | { type: 'code'; language: string; code: string; index: number };

export const MessageItem: React.FC<MessageItemProps> = ({ message, onRegenerate }) => {
  const [copied, setCopied] = useState(false);
  const [copiedCodeIndex, setCopiedCodeIndex] = useState<number | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const isUser = message.role === 'user';

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleCopyCode = (code: string, index: number) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeIndex(index);
    setTimeout(() => setCopiedCodeIndex(null), 1600);
  };

  const toggleSpeech = () => {
    if (typeof window === 'undefined') return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message.content.replace(/[#*`_]/g, ''));
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <article className={`flex w-full py-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`min-w-0 ${isUser ? 'max-w-[88%] sm:max-w-[78%]' : 'w-full'}`}>
        {isUser && message.attachments && message.attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap justify-end gap-2">
            {message.attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="flex max-w-full items-center gap-1.5 rounded-lg border border-[#454545] bg-[#2a2a2a] px-2.5 py-1 text-xs text-zinc-300"
              >
                <Paperclip className="h-3 w-3 shrink-0 text-zinc-400" />
                <span className="truncate">{attachment.name}</span>
              </div>
            ))}
          </div>
        )}

        {isUser ? (
          <div className="whitespace-pre-wrap break-words rounded-[22px] bg-[#303030] px-4 py-2.5 text-[15px] leading-6 text-zinc-100">
            {message.content || 'Please review the attached file.'}
          </div>
        ) : (
          <div className="text-[15px] leading-7 text-zinc-100">
            {renderFormattedContent(message.content, copiedCodeIndex, handleCopyCode)}
            {message.isStreaming && (
              <span className="ml-1 inline-block h-4 w-2 animate-pulse rounded-sm bg-zinc-200 align-middle" />
            )}

            {!message.isStreaming && message.content && (
              <div className="mt-3 flex items-center gap-1 text-zinc-500">
                <button
                  onClick={handleCopyMessage}
                  className="rounded-lg p-1.5 transition hover:bg-[#2f2f2f] hover:text-zinc-200"
                  title="Copy message"
                >
                  {copied ? <Check className="h-4 w-4 text-[#10a37f]" /> : <Copy className="h-4 w-4" />}
                </button>

                <button
                  onClick={toggleSpeech}
                  className={`rounded-lg p-1.5 transition hover:bg-[#2f2f2f] hover:text-zinc-200 ${
                    isSpeaking ? 'text-[#10a37f]' : ''
                  }`}
                  title={isSpeaking ? 'Stop reading' : 'Read aloud'}
                >
                  {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>

                {onRegenerate && (
                  <button
                    onClick={onRegenerate}
                    className="rounded-lg p-1.5 transition hover:bg-[#2f2f2f] hover:text-zinc-200"
                    title="Regenerate response"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
};

function renderFormattedContent(
  content: string,
  copiedCodeIndex: number | null,
  onCopyCode: (code: string, index: number) => void
) {
  const parts = splitContent(content);

  return (
    <div className="space-y-3">
      {parts.map((part, index) => {
        if (part.type === 'code') {
          const copied = copiedCodeIndex === part.index;

          return (
            <div
              key={`${part.type}-${index}`}
              className="overflow-hidden rounded-xl border border-[#3a3a3a] bg-[#0d0d0d]"
            >
              <div className="flex items-center justify-between border-b border-[#2f2f2f] bg-[#171717] px-4 py-2 text-xs text-zinc-400">
                <span className="font-mono">{part.language || 'text'}</span>
                <button
                  onClick={() => onCopyCode(part.code, part.index)}
                  className="flex items-center gap-1.5 rounded-md px-2 py-1 transition hover:bg-[#2a2a2a] hover:text-white"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#10a37f]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="overflow-x-auto p-4 text-sm leading-6 text-zinc-200">
                <code>{part.code}</code>
              </pre>
            </div>
          );
        }

        return (
          <div key={`${part.type}-${index}`} className="prose-chatgpt">
            {renderText(part.content)}
          </div>
        );
      })}
    </div>
  );
}

function splitContent(content: string): ContentPart[] {
  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  const parts: ContentPart[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let codeIndex = 0;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', content: content.slice(lastIndex, match.index) });
    }

    parts.push({
      type: 'code',
      language: match[1] || 'text',
      code: match[2],
      index: codeIndex++,
    });

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    parts.push({ type: 'text', content: content.slice(lastIndex) });
  }

  return parts.length > 0 ? parts : [{ type: 'text', content: '' }];
}

function renderText(text: string) {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let ordered = false;

  const flushList = () => {
    if (listItems.length === 0) return;

    const ListTag = ordered ? 'ol' : 'ul';
    elements.push(
      <ListTag key={`list-${elements.length}`} className={`${ordered ? 'list-decimal' : 'list-disc'} my-2 space-y-1 pl-6`}>
        {listItems.map((item, index) => (
          <li key={index}>{formatInline(item)}</li>
        ))}
      </ListTag>
    );

    listItems = [];
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();

    if (!trimmed) {
      flushList();
      return;
    }

    if (trimmed.startsWith('### ')) {
      flushList();
      elements.push(
        <h3 key={index} className="mt-4 text-base font-semibold text-white">
          {formatInline(trimmed.slice(4))}
        </h3>
      );
      return;
    }

    if (trimmed.startsWith('## ')) {
      flushList();
      elements.push(
        <h2 key={index} className="mt-5 text-lg font-semibold text-white">
          {formatInline(trimmed.slice(3))}
        </h2>
      );
      return;
    }

    if (trimmed.startsWith('# ')) {
      flushList();
      elements.push(
        <h1 key={index} className="mt-5 text-xl font-semibold text-white">
          {formatInline(trimmed.slice(2))}
        </h1>
      );
      return;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (ordered) flushList();
      ordered = false;
      listItems.push(trimmed.slice(2));
      return;
    }

    if (/^\d+\.\s/.test(trimmed)) {
      if (!ordered) flushList();
      ordered = true;
      listItems.push(trimmed.replace(/^\d+\.\s/, ''));
      return;
    }

    if (trimmed.startsWith('> ')) {
      flushList();
      elements.push(
        <blockquote key={index} className="my-3 border-l-2 border-[#555555] pl-3 text-zinc-300">
          {formatInline(trimmed.slice(2))}
        </blockquote>
      );
      return;
    }

    flushList();
    elements.push(
      <p key={index} className="my-2 break-words text-zinc-100">
        {formatInline(line)}
      </p>
    );
  });

  flushList();
  return elements;
}

function formatInline(text: string) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean);

  return parts.map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={index} className="rounded bg-[#303030] px-1.5 py-0.5 font-mono text-sm text-zinc-100">
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }

    return part;
  });
}
