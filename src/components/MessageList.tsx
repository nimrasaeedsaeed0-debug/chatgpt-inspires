'use client';

import React, { useEffect, useRef } from 'react';
import { Message } from '../lib/types';
import { MessageItem } from './MessageItem';

interface MessageListProps {
  messages: Message[];
  onRegenerate: () => void;
}

export const MessageList: React.FC<MessageListProps> = ({ messages, onRegenerate }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, messages[messages.length - 1]?.content]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-4 sm:py-6">
      <div className="mx-auto w-full max-w-3xl">
        {messages.map((message, index) => (
          <MessageItem
            key={message.id || index}
            message={message}
            onRegenerate={
              index === messages.length - 1 && message.role === 'assistant' ? onRegenerate : undefined
            }
          />
        ))}
        <div ref={bottomRef} className="h-4" />
      </div>
    </div>
  );
};
