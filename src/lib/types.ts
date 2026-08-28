export type Role = 'user' | 'assistant' | 'system';

export type ModelType = 'instant' | 'thinking' | 'gpt-4o' | 'gpt-4o-mini' | 'browsing';

export interface Attachment {
  id: string;
  name: string;
  size: number;
  type: string;
  url?: string;
  content?: string;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  model?: ModelType;
  thoughtProcess?: string;
  isStreaming?: boolean;
  attachments?: Attachment[];
  reactions?: {
    thumbsUp?: boolean;
    thumbsDown?: boolean;
  };
}

export interface Conversation {
  id: string;
  title: string;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
  model: ModelType;
  projectId?: string;
  messages: Message[];
}

export interface Project {
  id: string;
  title: string;
  description?: string;
  createdAt: number;
}

export interface UserSettings {
  apiKey: string;
  geminiApiKey: string;
  customBaseUrl: string;
  apiProvider: 'mock' | 'openai' | 'gemini' | 'custom';
  defaultModel: ModelType;
  userName: string;
  userTier: string;
  theme: 'dark' | 'light' | 'system';
  customInstructions: {
    aboutUser: string;
    responseStyle: string;
  };
  soundEffects: boolean;
  voicePitch: number;
  voiceRate: number;
}
