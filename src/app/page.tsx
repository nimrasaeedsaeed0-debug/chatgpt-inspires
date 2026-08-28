'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Header } from '../components/Header';
import { EmptyState } from '../components/EmptyState';
import { ChatInput } from '../components/ChatInput';
import { MessageList } from '../components/MessageList';
import { SearchModal } from '../components/SearchModal';
import { SettingsModal, SettingsTab } from '../components/SettingsModal';
import { Attachment, Conversation, Message, ModelInfo, ModelType, UserSettings } from '../lib/types';
import {
  getSavedConversations,
  getSavedSettings,
  saveConversations,
  saveSettings,
} from '../lib/storage';
import { generateImage, streamAIChat } from '../lib/ai-engine';
import { DEFAULT_IMAGE_MODEL_ID, DEFAULT_MODEL_ID } from '../lib/model-registry';

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export default function Home() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentModel, setCurrentModel] = useState<ModelType>(DEFAULT_MODEL_ID);
  const [isStreaming, setIsStreaming] = useState(false);
  const [settings, setSettings] = useState<UserSettings>(getSavedSettings());
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [modelsLoading, setModelsLoading] = useState(true);
  const [modelsError, setModelsError] = useState('');

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTab>('general');

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const loadedConversations = getSavedConversations();
    const loadedSettings = getSavedSettings();

    setConversations(loadedConversations);
    setSettings(loadedSettings);
    setCurrentModel(loadedSettings.defaultModel || 'instant');
    setActiveConvId(loadedConversations[0]?.id || null);
    setSidebarOpen(window.matchMedia('(min-width: 768px)').matches);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadModels = async () => {
      setModelsLoading(true);
      setModelsError('');

      try {
        const response = await fetch('/api/models');
        if (!response.ok) throw new Error('Could not load model list.');

        const json = await response.json();
        const loadedModels = Array.isArray(json.models) ? json.models : [];

        if (!cancelled) {
          setModels(loadedModels);
          setModelsError(Array.isArray(json.errors) ? json.errors[0] || '' : '');
        }
      } catch {
        if (!cancelled) {
          setModels([]);
          setModelsError('Model loading failed. Check server configuration and try refreshing.');
        }
      } finally {
        if (!cancelled) setModelsLoading(false);
      }
    };

    void loadModels();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        handleNewChat();
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        setIsSearchOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isStreaming, settings.defaultModel]);

  const activeConversation = conversations.find((conversation) => conversation.id === activeConvId);
  const currentMessages = activeConversation?.messages || [];

  const handleNewChat = () => {
    if (isStreaming) handleStopStreaming();
    setActiveConvId(null);
    setCurrentModel(settings.defaultModel || 'instant');
  };

  const handleSelectConversation = (id: string) => {
    if (isStreaming) handleStopStreaming();

    const conversation = conversations.find((item) => item.id === id);
    if (!conversation) return;

    setActiveConvId(id);
    setCurrentModel(conversation.model || settings.defaultModel || 'instant');
    setSidebarOpen(window.matchMedia('(min-width: 768px)').matches);
  };

  const handleDeleteConversation = (id: string) => {
    const updated = conversations.filter((conversation) => conversation.id !== id);
    setConversations(updated);
    saveConversations(updated);

    if (activeConvId === id) {
      setActiveConvId(updated[0]?.id || null);
    }
  };

  const handleRenameConversation = (id: string, newTitle: string) => {
    const updated = conversations.map((conversation) =>
      conversation.id === id ? { ...conversation, title: newTitle } : conversation
    );

    setConversations(updated);
    saveConversations(updated);
  };

  const handleTogglePin = (id: string) => {
    const updated = conversations.map((conversation) =>
      conversation.id === id ? { ...conversation, pinned: !conversation.pinned } : conversation
    );

    setConversations(updated);
    saveConversations(updated);
  };

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
  };

  const handleSendMessage = async (
    content: string,
    model: ModelType,
    attachments?: Attachment[],
    mode: 'chat' | 'image' = 'chat',
    baseConversations = conversations
  ) => {
    if (!content.trim() && (!attachments || attachments.length === 0)) return;

    const timestamp = Date.now();
    let targetConvId = activeConvId;
    let nextConversations = [...baseConversations];

    if (!targetConvId || !nextConversations.some((conversation) => conversation.id === targetConvId)) {
      const newConversation: Conversation = {
        id: makeId('conv'),
        title: createTitle(content, attachments),
        pinned: false,
        createdAt: timestamp,
        updatedAt: timestamp,
        model,
        messages: [],
      };

      targetConvId = newConversation.id;
      nextConversations = [newConversation, ...nextConversations];
      setActiveConvId(targetConvId);
    }

    const userMessage: Message = {
      id: makeId('msg'),
      role: 'user',
      content: content.trim(),
      timestamp,
      attachments,
    };

    const assistantPlaceholderId = makeId('msg');
    const assistantMessage: Message = {
      id: assistantPlaceholderId,
      role: 'assistant',
      content: '',
      timestamp: timestamp + 1,
      model,
      isStreaming: true,
    };

    const targetConversation = nextConversations.find((conversation) => conversation.id === targetConvId);
    if (!targetConversation) return;

    const isFirstMessage = targetConversation.messages.length === 0;
    const updatedConversation: Conversation = {
      ...targetConversation,
      title: isFirstMessage ? createTitle(content, attachments) : targetConversation.title,
      model,
      updatedAt: timestamp,
      messages: [...targetConversation.messages, userMessage, assistantMessage],
    };

    nextConversations = nextConversations.map((conversation) =>
      conversation.id === targetConvId ? updatedConversation : conversation
    );

    setConversations(nextConversations);
    saveConversations(nextConversations);
    setCurrentModel(model);
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (mode === 'image') {
      try {
        const imageModel = models.find((item) => item.id === model && item.capabilities.includes('image'))
          ? model
          : models.find((item) => item.capabilities.includes('image'))?.id || DEFAULT_IMAGE_MODEL_ID;
        const result = await generateImage(content.trim(), imageModel, controller.signal);

        setIsStreaming(false);
        abortControllerRef.current = null;
        setConversations((previous) => {
          const updated = previous.map((conversation) =>
            conversation.id === targetConvId
              ? {
                  ...conversation,
                  updatedAt: Date.now(),
                  messages: conversation.messages.map((message) =>
                    message.id === assistantPlaceholderId
                      ? {
                          ...message,
                          content: result.text || `Generated image with ${result.model || 'the selected image model'}.`,
                          imageUrl: result.imageUrl,
                          model: imageModel,
                          isStreaming: false,
                        }
                      : message
                  ),
                }
              : conversation
          );

          saveConversations(updated);
          return updated;
        });
      } catch (error: any) {
        setIsStreaming(false);
        abortControllerRef.current = null;
        setConversations((previous) => {
          const updated = previous.map((conversation) =>
            conversation.id === targetConvId
              ? {
                  ...conversation,
                  messages: conversation.messages.map((message) =>
                    message.id === assistantPlaceholderId
                      ? {
                          ...message,
                          content: error?.message || 'Image generation failed.',
                          isStreaming: false,
                        }
                      : message
                  ),
                }
              : conversation
          );

          saveConversations(updated);
          return updated;
        });
      }

      return;
    }

    await streamAIChat(
      [...targetConversation.messages, userMessage],
      model,
      settings,
      {
        onChunk: (chunk) => {
          setConversations((previous) =>
            previous.map((conversation) =>
              conversation.id === targetConvId
                ? {
                    ...conversation,
                    messages: conversation.messages.map((message) =>
                      message.id === assistantPlaceholderId
                        ? { ...message, content: message.content + chunk, isStreaming: true }
                        : message
                    ),
                  }
                : conversation
            )
          );
        },
        onComplete: (fullText) => {
          setIsStreaming(false);
          abortControllerRef.current = null;

          setConversations((previous) => {
            const updated = previous.map((conversation) =>
              conversation.id === targetConvId
                ? {
                    ...conversation,
                    updatedAt: Date.now(),
                    messages: conversation.messages.map((message) =>
                      message.id === assistantPlaceholderId
                        ? { ...message, content: fullText, isStreaming: false }
                        : message
                    ),
                  }
                : conversation
            );

            saveConversations(updated);
            return updated;
          });
        },
        onError: (error) => {
          setIsStreaming(false);
          abortControllerRef.current = null;

          setConversations((previous) => {
            const updated = previous.map((conversation) =>
              conversation.id === targetConvId
                ? {
                    ...conversation,
                    messages: conversation.messages.map((message) =>
                      message.id === assistantPlaceholderId
                        ? {
                            ...message,
                            content: message.content || error.message,
                            isStreaming: false,
                          }
                        : message
                    ),
                  }
                : conversation
            );

            saveConversations(updated);
            return updated;
          });
        },
      },
      controller.signal
    );
  };

  const handleRegenerate = () => {
    if (!activeConversation || activeConversation.messages.length < 2 || isStreaming) return;

    const messagesWithoutLastAssistant = [...activeConversation.messages];
    const lastMessage = messagesWithoutLastAssistant.pop();
    if (lastMessage?.role !== 'assistant') return;

    const lastUserMessage = [...messagesWithoutLastAssistant].reverse().find((message) => message.role === 'user');
    if (!lastUserMessage) return;

    const updatedConversation = {
      ...activeConversation,
      messages: messagesWithoutLastAssistant,
      updatedAt: Date.now(),
    };
    const updatedConversations = conversations.map((conversation) =>
      conversation.id === activeConversation.id ? updatedConversation : conversation
    );

    setConversations(updatedConversations);
    saveConversations(updatedConversations);
    void handleSendMessage(
      lastUserMessage.content,
      currentModel,
      lastUserMessage.attachments,
      'chat',
      updatedConversations
    );
  };

  const handleSaveSettings = (newSettings: UserSettings) => {
    setSettings(newSettings);
    setCurrentModel(newSettings.defaultModel);
    saveSettings(newSettings);
  };

  const handleClearAllConversations = () => {
    setConversations([]);
    setActiveConvId(null);
    saveConversations([]);
  };

  const openSettings = (tab: SettingsTab = 'general') => {
    setSettingsInitialTab(tab);
    setIsSettingsOpen(true);
  };

  return (
    <div className="flex h-dvh w-screen overflow-hidden bg-[#212121] text-[#ececec]">
      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-20 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((value) => !value)}
        conversations={conversations}
        activeConvId={activeConvId}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        onDeleteConversation={handleDeleteConversation}
        onRenameConversation={handleRenameConversation}
        onTogglePin={handleTogglePin}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenSettings={() => openSettings('general')}
        onOpenMemory={() => openSettings('memory')}
        settings={settings}
      />

      <main className="flex min-w-0 flex-1 flex-col bg-[#212121]">
        <Header
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((value) => !value)}
          onNewChat={handleNewChat}
          onOpenSearch={() => setIsSearchOpen(true)}
        />

        <section className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          {currentMessages.length === 0 ? (
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <EmptyState onSelectSuggestion={(prompt) => handleSendMessage(prompt, currentModel)} />
            </div>
          ) : (
            <MessageList messages={currentMessages} onRegenerate={handleRegenerate} />
          )}
        </section>

        <ChatInput
          onSendMessage={handleSendMessage}
          isStreaming={isStreaming}
          onStopStreaming={handleStopStreaming}
          currentModel={currentModel}
          onModelChange={setCurrentModel}
          models={models}
          modelsLoading={modelsLoading}
          modelsError={modelsError}
        />
      </main>

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        conversations={conversations}
        onSelectConversation={handleSelectConversation}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        initialTab={settingsInitialTab}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        conversations={conversations}
        onClearAllConversations={handleClearAllConversations}
        models={models}
        modelsLoading={modelsLoading}
        modelsError={modelsError}
      />
    </div>
  );
}

function createTitle(content: string, attachments?: Attachment[]) {
  const fromText = content.trim().replace(/\s+/g, ' ').slice(0, 46);
  if (fromText) return fromText;
  return attachments?.[0]?.name ? `Review ${attachments[0].name}` : 'New chat';
}
