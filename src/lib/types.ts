export type Role = 'user' | 'assistant' | 'system';

export type ModelType = 'instant' | 'thinking' | 'gpt-4o' | 'gpt-4o-mini';

export interface Attachment {
  id: string;
  name: string;
  size: number;
  type: string;
  content?: string;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  model?: ModelType;
  isStreaming?: boolean;
  attachments?: Attachment[];
}

export interface Conversation {
  id: string;
  title: string;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
  model: ModelType;
  messages: Message[];
}

export interface UserSettings {
  defaultModel: ModelType;
  userName: string;
  customInstructions: {
    aboutUser: string;
    responseStyle: string;
  };
  soundEffects: boolean;
}
