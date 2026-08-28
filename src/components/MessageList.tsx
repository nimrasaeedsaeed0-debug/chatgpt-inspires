'use client';

import React, { useEffect, useRef } from 'react';
import { Message } from '../lib/types';
import { MessageItem } from './MessageItem';

interface MessageListProps {
  messages: Message[];
  onRegenerate: () => void;
  onEditPrompt: (content: string) => void;
}

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  onRegenerate,
  onEditPrompt,
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, messages[messages.length - 1]?.content]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {messages.map((message, index) => (
          <MessageItem
            key={message.id || index}
            message={message}
            onRegenerate={index === messages.length - 1 && message.role === 'assistant' ? onRegenerate : undefined}
            onEditPrompt={message.role === 'user' ? onEditPrompt : undefined}
          />
        ))}
        <div ref={bottomRef} className="h-4" />
      </div>
    </div>
  );
};
