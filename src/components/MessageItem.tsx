'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Volume2,
  VolumeX,
  ChevronDown,
  ChevronUp,
  Brain,
  Edit3,
  Paperclip,
} from 'lucide-react';
import { Message } from '../lib/types';

interface MessageItemProps {
  message: Message;
  onRegenerate?: () => void;
  onEditPrompt?: (content: string) => void;
}

type ContentPart =
  | { type: 'text'; content: string }
  | { type: 'code'; language: string; code: string; index: number };

export const MessageItem: React.FC<MessageItemProps> = ({
  message,
  onRegenerate,
  onEditPrompt,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedCodeIndex, setCopiedCodeIndex] = useState<number | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showThought, setShowThought] = useState(false);
  const [reaction, setReaction] = useState<'up' | 'down' | null>(
    message.reactions?.thumbsUp ? 'up' : message.reactions?.thumbsDown ? 'down' : null
  );

  const isUser = message.role === 'user';

  // Copy full message
  const handleCopyMessage = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Copy specific code block
  const handleCopyCode = (code: string, index: number) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeIndex(index);
    setTimeout(() => setCopiedCodeIndex(null), 2000);
  };

  // Text to speech
  const toggleSpeech = () => {
    if (typeof window === 'undefined') return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message.content.replace(/[#*`_]/g, ''));
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  // Simple and robust markdown-to-React parser for code blocks, tables, and typography
  const renderFormattedContent = (content: string) => {
    // Split by code blocks ```lang ... ```
    const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    const parts: ContentPart[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let codeBlockCount = 0;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push({
          type: 'text',
          content: content.substring(lastIndex, match.index),
        });
      }

      parts.push({
        type: 'code',
        language: match[1] || 'plaintext',
        code: match[2],
        index: codeBlockCount++,
      });

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < content.length) {
      parts.push({
        type: 'text',
        content: content.substring(lastIndex),
      });
    }

    return (
      <div className="space-y-3">
        {parts.map((part, idx) => {
          if (part.type === 'code') {
            const isCodeCopied = copiedCodeIndex === part.index;
            return (
              <div
                key={idx}
                className="my-3 rounded-xl overflow-hidden border border-[#2f2f2f] bg-[#000000] text-zinc-200 shadow-md"
              >
                {/* Code header bar */}
                <div className="flex items-center justify-between px-4 py-2 bg-[#171717] border-b border-[#2a2a2a] text-xs text-zinc-400 select-none">
                  <span className="font-mono lowercase text-zinc-300 font-semibold">
                    {part.language || 'code'}
                  </span>
                  <button
                    onClick={() => handleCopyCode(part.code, part.index)}
                    className="flex items-center gap-1.5 hover:text-white transition py-0.5 px-2 rounded hover:bg-[#262626]"
                  >
                    {isCodeCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy code</span>
                      </>
                    )}
                  </button>
                </div>
                {/* Code block body */}
                <div className="p-4 overflow-x-auto font-mono text-xs leading-relaxed text-emerald-300/90 selection:bg-emerald-800">
                  <pre>{part.code}</pre>
                </div>
              </div>
            );
          } else {
            return (
              <div key={idx} className="prose-chatgpt">
                {renderTextParagraphs(part.content)}
              </div>
            );
          }
        })}
      </div>
    );
  };

  // Render paragraphs, headings, bullet lists, bold/italic, tables
  const renderTextParagraphs = (text: string) => {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];
    let listBuffer: string[] = [];
    let isOrdered = false;

    const flushList = () => {
      if (listBuffer.length > 0) {
        if (isOrdered) {
          elements.push(
            <ol key={`ol-${elements.length}`} className="list-decimal pl-6 space-y-1 my-2">
              {listBuffer.map((li, i) => (
                <li key={i}>{formatInline(li)}</li>
              ))}
            </ol>
          );
        } else {
          elements.push(
            <ul key={`ul-${elements.length}`} className="list-disc pl-6 space-y-1 my-2">
              {listBuffer.map((li, i) => (
                <li key={i}>{formatInline(li)}</li>
              ))}
            </ul>
          );
        }
        listBuffer = [];
      }
    };

    lines.forEach((line, index) => {
      const trimmed = line.trim();

      if (trimmed.startsWith('# ')) {
        flushList();
        elements.push(
          <h1 key={index} className="text-xl font-bold text-white mt-4 mb-2">
            {formatInline(trimmed.substring(2))}
          </h1>
        );
      } else if (trimmed.startsWith('## ')) {
        flushList();
        elements.push(
          <h2 key={index} className="text-lg font-bold text-white mt-3 mb-1.5">
            {formatInline(trimmed.substring(3))}
          </h2>
        );
      } else if (trimmed.startsWith('### ')) {
        flushList();
        elements.push(
          <h3 key={index} className="text-base font-semibold text-white mt-3 mb-1">
            {formatInline(trimmed.substring(4))}
          </h3>
        );
      } else if (trimmed.startsWith('#### ')) {
        flushList();
        elements.push(
          <h4 key={index} className="text-sm font-semibold text-white mt-2 mb-1">
            {formatInline(trimmed.substring(5))}
          </h4>
        );
      } else if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
        if (isOrdered && listBuffer.length > 0) flushList();
        isOrdered = false;
        listBuffer.push(trimmed.substring(2));
      } else if (/^\d+\.\s/.test(trimmed)) {
        if (!isOrdered && listBuffer.length > 0) flushList();
        isOrdered = true;
        listBuffer.push(trimmed.replace(/^\d+\.\s/, ''));
      } else if (trimmed.startsWith('> ')) {
        flushList();
        elements.push(
          <blockquote key={index} className="border-l-2 border-emerald-500 pl-3 italic text-zinc-400 my-2">
            {formatInline(trimmed.substring(2))}
          </blockquote>
        );
      } else if (trimmed === '---') {
        flushList();
        elements.push(<hr key={index} className="border-zinc-700 my-4" />);
      } else if (trimmed === '') {
        flushList();
      } else {
        flushList();
        elements.push(
          <p key={index} className="my-1.5 leading-relaxed text-zinc-200">
            {formatInline(line)}
          </p>
        );
      }
    });

    flushList();
    return elements;
  };

  const formatInline = (str: string) => {
    // Process inline markdown: **bold**, *italic*, `code`, [link](url)
    const boldRegex = /\*\*(.*?)\*\*/g;
    const parts = [];
    let last = 0;
    let match: RegExpExecArray | null;

    while ((match = boldRegex.exec(str)) !== null) {
      if (match.index > last) {
        parts.push(str.substring(last, match.index));
      }
      parts.push(<strong key={match.index} className="text-white font-semibold">{match[1]}</strong>);
      last = match.index + match[0].length;
    }
    if (last < str.length) {
      parts.push(str.substring(last));
    }
    return parts;
  };

  return (
    <div className={`w-full py-4 group ${isUser ? 'flex justify-end' : 'flex justify-start'}`}>
      <div className={`max-w-3xl w-full flex gap-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
        {/* Assistant Avatar */}
        {!isUser && (
          <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-black flex-shrink-0 shadow-sm mt-0.5">
            <Sparkles className="w-4 h-4 text-black fill-black" />
          </div>
        )}

        {/* Message Bubble & Content Area */}
        <div className={`flex flex-col ${isUser ? 'items-end max-w-[85%]' : 'flex-1 min-w-0'}`}>
          {/* Attached Files for User */}
          {isUser && message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {message.attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-1.5 bg-[#2a2a2a] border border-[#383838] px-2.5 py-1 rounded-lg text-xs text-zinc-300"
                >
                  <Paperclip className="w-3 h-3 text-zinc-400" />
                  <span className="truncate max-w-[140px]">{att.name}</span>
                </div>
              ))}
            </div>
          )}

          {/* User Bubble */}
          {isUser ? (
            <div className="relative bg-[#2f2f2f] text-zinc-100 px-4 py-2.5 rounded-3xl text-sm leading-relaxed whitespace-pre-wrap shadow-sm">
              {message.content}
            </div>
          ) : (
            <div className="w-full">
              {/* Deep Thinking Collapsible Box */}
              {message.thoughtProcess && (
                <div className="mb-3 border border-[#2f2f2f] bg-[#141414] rounded-xl overflow-hidden">
                  <button
                    onClick={() => setShowThought(!showThought)}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs text-zinc-400 hover:text-zinc-200 hover:bg-[#1c1c1c] transition"
                  >
                    <div className="flex items-center gap-2">
                      <Brain className="w-3.5 h-3.5 text-purple-400" />
                      <span>Thinking Process</span>
                    </div>
                    {showThought ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {showThought && (
                    <div className="p-3 bg-[#0d0d0d] text-xs font-mono text-zinc-400 border-t border-[#262626] whitespace-pre-wrap leading-relaxed">
                      {message.thoughtProcess}
                    </div>
                  )}
                </div>
              )}

              {/* Assistant Message Body */}
              <div className="text-sm text-zinc-100">
                {renderFormattedContent(message.content)}
                {message.isStreaming && (
                  <span className="inline-block w-2 h-4 bg-emerald-400 animate-pulse ml-1 align-middle" />
                )}
              </div>

              {/* Message Actions Bar (ChatGPT style) */}
              {!message.isStreaming && (
                <div className="flex items-center gap-1 mt-3 text-zinc-500 select-none">
                  {/* Copy button */}
                  <button
                    onClick={handleCopyMessage}
                    className="p-1.5 hover:text-zinc-200 hover:bg-[#212121] rounded-lg transition"
                    title="Copy message"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>

                  {/* Read aloud (TTS) */}
                  <button
                    onClick={toggleSpeech}
                    className={`p-1.5 hover:text-zinc-200 hover:bg-[#212121] rounded-lg transition ${
                      isSpeaking ? 'text-emerald-400 animate-pulse' : ''
                    }`}
                    title={isSpeaking ? 'Stop reading aloud' : 'Read aloud'}
                  >
                    {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>

                  {/* Thumbs up */}
                  <button
                    onClick={() => setReaction(reaction === 'up' ? null : 'up')}
                    className={`p-1.5 hover:text-zinc-200 hover:bg-[#212121] rounded-lg transition ${
                      reaction === 'up' ? 'text-emerald-400 bg-[#212121]' : ''
                    }`}
                    title="Good response"
                  >
                    <ThumbsUp className="w-4 h-4" />
                  </button>

                  {/* Thumbs down */}
                  <button
                    onClick={() => setReaction(reaction === 'down' ? null : 'down')}
                    className={`p-1.5 hover:text-zinc-200 hover:bg-[#212121] rounded-lg transition ${
                      reaction === 'down' ? 'text-rose-400 bg-[#212121]' : ''
                    }`}
                    title="Bad response"
                  >
                    <ThumbsDown className="w-4 h-4" />
                  </button>

                  {/* Regenerate */}
                  {onRegenerate && (
                    <button
                      onClick={onRegenerate}
                      className="p-1.5 hover:text-zinc-200 hover:bg-[#212121] rounded-lg transition"
                      title="Regenerate response"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
