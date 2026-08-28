'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Sidebar } from '../components/Sidebar';
import { Header } from '../components/Header';
import { EmptyState } from '../components/EmptyState';
import { ChatInput } from '../components/ChatInput';
import { MessageList } from '../components/MessageList';
import { VoiceModeModal } from '../components/VoiceModeModal';
import { SearchModal } from '../components/SearchModal';
import { SettingsModal } from '../components/SettingsModal';
import { ProjectModal } from '../components/ProjectModal';
import {
  Conversation,
  Message,
  ModelType,
  Project,
  UserSettings,
  Attachment,
} from '../lib/types';
import {
  getSavedConversations,
  saveConversations,
  getSavedSettings,
  saveSettings,
  getSavedProjects,
  saveProjects,
} from '../lib/storage';
import { streamAIChat } from '../lib/ai-engine';

export default function Home() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeMode, setActiveMode] = useState<'chat' | 'work'>('chat');
  const [currentModel, setCurrentModel] = useState<ModelType>('instant');
  const [isStreaming, setIsStreaming] = useState(false);
  const [settings, setSettings] = useState<UserSettings>(getSavedSettings());
  const [projects, setProjects] = useState<Project[]>([]);

  // Modals state
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Load from local storage on mount
  useEffect(() => {
    const loadedConversations = getSavedConversations();
    const loadedSettings = getSavedSettings();
    const loadedProjects = getSavedProjects();

    setConversations(loadedConversations);
    setSettings(loadedSettings);
    setProjects(loadedProjects);
    setCurrentModel(loadedSettings.defaultModel || 'instant');

    // Default to first conversation if exists, otherwise empty new chat
    if (loadedConversations.length > 0) {
      setActiveConvId(loadedConversations[0].id);
    }
  }, []);

  // Global Keyboard shortcuts (Cmd+K / Ctrl+K for new chat)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        handleNewChat();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'f') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [conversations]);

  const activeConversation = conversations.find((c) => c.id === activeConvId);
  const currentMessages = activeConversation ? activeConversation.messages : [];

  // Start a new chat
  const handleNewChat = () => {
    if (isStreaming) {
      handleStopStreaming();
    }
    const newConv: Conversation = {
      id: 'conv-' + Date.now(),
      title: 'New chat',
      pinned: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      model: currentModel,
      messages: [],
    };

    const updated = [newConv, ...conversations];
    setConversations(updated);
    setActiveConvId(newConv.id);
    saveConversations(updated);
  };

  // Select conversation
  const handleSelectConversation = (id: string) => {
    if (isStreaming) {
      handleStopStreaming();
    }
    setActiveConvId(id);
    const conv = conversations.find((c) => c.id === id);
    if (conv && conv.model) {
      setCurrentModel(conv.model);
    }
  };

  // Delete conversation
  const handleDeleteConversation = (id: string) => {
    const updated = conversations.filter((c) => c.id !== id);
    setConversations(updated);
    saveConversations(updated);
    if (activeConvId === id) {
      setActiveConvId(updated.length > 0 ? updated[0].id : null);
    }
  };

  // Rename conversation
  const handleRenameConversation = (id: string, newTitle: string) => {
    const updated = conversations.map((c) => (c.id === id ? { ...c, title: newTitle } : c));
    setConversations(updated);
    saveConversations(updated);
  };

  // Toggle Pin
  const handleTogglePin = (id: string) => {
    const updated = conversations.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c));
    setConversations(updated);
    saveConversations(updated);
  };

  // Stop Streaming
  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  };

  // Send message
  const handleSendMessage = async (
    content: string,
    model: ModelType,
    attachments?: Attachment[]
  ) => {
    if (!content.trim() && (!attachments || attachments.length === 0)) return;

    let targetConvId = activeConvId;
    let currentConvList = [...conversations];

    // If no active conversation exists, create one
    if (!targetConvId || !currentConvList.find((c) => c.id === targetConvId)) {
      const newTitle = content.slice(0, 30) || 'New chat';
      const newConv: Conversation = {
        id: 'conv-' + Date.now(),
        title: newTitle,
        pinned: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        model,
        messages: [],
      };
      targetConvId = newConv.id;
      currentConvList = [newConv, ...currentConvList];
      setActiveConvId(targetConvId);
    }

    const userMessage: Message = {
      id: 'msg-' + Date.now(),
      role: 'user',
      content,
      timestamp: Date.now(),
      attachments,
    };

    const assistantPlaceholderId = 'msg-' + (Date.now() + 1);
    const assistantMessage: Message = {
      id: assistantPlaceholderId,
      role: 'assistant',
      content: '',
      timestamp: Date.now() + 1,
      model,
      isStreaming: true,
    };

    // Update conversation with user message + assistant placeholder
    const convIndex = currentConvList.findIndex((c) => c.id === targetConvId);
    const targetConv = currentConvList[convIndex];

    // Generate smart title if this was the first message
    const isFirstMessage = targetConv.messages.length === 0;
    const title = isFirstMessage ? content.slice(0, 32) : targetConv.title;

    const updatedMessages = [...targetConv.messages, userMessage, assistantMessage];
    const updatedConv: Conversation = {
      ...targetConv,
      title,
      model,
      updatedAt: Date.now(),
      messages: updatedMessages,
    };

    currentConvList[convIndex] = updatedConv;
    setConversations(currentConvList);
    saveConversations(currentConvList);
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await streamAIChat(
        [...targetConv.messages, userMessage],
        model,
        settings,
        {
          onThought: (thought) => {
            setConversations((prev) =>
              prev.map((c) => {
                if (c.id !== targetConvId) return c;
                return {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantPlaceholderId ? { ...m, thoughtProcess: thought } : m
                  ),
                };
              })
            );
          },
          onChunk: (chunk) => {
            setConversations((prev) =>
              prev.map((c) => {
                if (c.id !== targetConvId) return c;
                return {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantPlaceholderId
                      ? { ...m, content: m.content + chunk, isStreaming: true }
                      : m
                  ),
                };
              })
            );
          },
          onComplete: (fullText, thought) => {
            setIsStreaming(false);
            setConversations((prev) => {
              const updated = prev.map((c) => {
                if (c.id !== targetConvId) return c;
                return {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantPlaceholderId
                      ? { ...m, content: fullText, thoughtProcess: thought, isStreaming: false }
                      : m
                  ),
                };
              });
              saveConversations(updated);
              return updated;
            });
          },
          onError: (err) => {
            setIsStreaming(false);
            setConversations((prev) => {
              const updated = prev.map((c) => {
                if (c.id !== targetConvId) return c;
                return {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantPlaceholderId
                      ? {
                          ...m,
                          content:
                            m.content ||
                            `*Generation stopped or encountered an issue: ${err.message}*`,
                          isStreaming: false,
                        }
                      : m
                  ),
                };
              });
              saveConversations(updated);
              return updated;
            });
          },
        },
        controller.signal
      );
    } catch (err: any) {
      console.error(err);
      setIsStreaming(false);
    }
  };

  // Regenerate last assistant response
  const handleRegenerate = () => {
    if (!activeConversation || activeConversation.messages.length < 2) return;
    const msgs = [...activeConversation.messages];
    const lastMsg = msgs[msgs.length - 1];
    if (lastMsg.role !== 'assistant') return;

    // Remove last assistant message
    msgs.pop();
    const lastUserMsg = msgs[msgs.length - 1];

    setConversations((prev) =>
      prev.map((c) => (c.id === activeConvId ? { ...c, messages: msgs } : c))
    );

    if (lastUserMsg) {
      handleSendMessage(lastUserMsg.content, currentModel, lastUserMsg.attachments);
    }
  };

  // Save Settings
  const handleSaveSettings = (newSettings: UserSettings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  // Clear all chats
  const handleClearAllConversations = () => {
    setConversations([]);
    setActiveConvId(null);
    saveConversations([]);
  };

  // Project handlers
  const handleCreateProject = (title: string, description: string) => {
    const newProj: Project = {
      id: 'proj-' + Date.now(),
      title,
      description,
      createdAt: Date.now(),
    };
    const updated = [newProj, ...projects];
    setProjects(updated);
    saveProjects(updated);
  };

  const handleDeleteProject = (id: string) => {
    const updated = projects.filter((p) => p.id !== id);
    setProjects(updated);
    saveProjects(updated);
  };

  return (
    <div className="flex h-screen w-screen bg-[#0d0d0d] text-[#ececec] overflow-hidden">
      {/* Left Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        conversations={conversations}
        activeConvId={activeConvId}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        onDeleteConversation={handleDeleteConversation}
        onRenameConversation={handleRenameConversation}
        onTogglePin={handleTogglePin}
        projects={projects}
        onOpenProjects={() => setIsProjectsOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        settings={settings}
      />

      {/* Main Chat View Area */}
      <div className="flex-1 flex flex-col h-full relative overflow-hidden bg-[#0d0d0d]">
        {/* Top Header */}
        <Header
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          activeMode={activeMode}
          onModeChange={(mode) => setActiveMode(mode)}
          onNewChat={handleNewChat}
          onRefresh={() => handleSelectConversation(activeConvId || '')}
          onShare={() => {
            navigator.clipboard?.writeText(window.location.href);
            alert('Chat link copied to clipboard!');
          }}
          onOpenSearch={() => setIsSearchOpen(true)}
        />

        {/* Content Area: Empty State vs Message Thread */}
        <div className="flex-1 flex flex-col overflow-hidden relative">
          {currentMessages.length === 0 ? (
            <div className="flex-1 flex flex-col justify-center">
              <EmptyState onSelectSuggestion={(s) => handleSendMessage(s, currentModel)} />
            </div>
          ) : (
            <MessageList
              messages={currentMessages}
              onRegenerate={handleRegenerate}
              onEditPrompt={(text) => {
                // Pre-fill input
              }}
            />
          )}
        </div>

        {/* Bottom Input Area */}
        <ChatInput
          onSendMessage={handleSendMessage}
          isStreaming={isStreaming}
          onStopStreaming={handleStopStreaming}
          currentModel={currentModel}
          onModelChange={setCurrentModel}
          onOpenVoiceMode={() => setIsVoiceOpen(true)}
        />
      </div>

      {/* Modals & Overlays */}
      <VoiceModeModal
        isOpen={isVoiceOpen}
        onClose={() => setIsVoiceOpen(false)}
        onSendTranscript={(text) => handleSendMessage(text, currentModel)}
        settings={settings}
      />

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        conversations={conversations}
        onSelectConversation={handleSelectConversation}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        conversations={conversations}
        onClearAllConversations={handleClearAllConversations}
      />

      <ProjectModal
        isOpen={isProjectsOpen}
        onClose={() => setIsProjectsOpen(false)}
        projects={projects}
        onCreateProject={handleCreateProject}
        onDeleteProject={handleDeleteProject}
      />
    </div>
  );
}
