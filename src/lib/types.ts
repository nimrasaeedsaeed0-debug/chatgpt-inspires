export type Role = 'user' | 'assistant' | 'system';

export type ModelProvider = 'openrouter' | 'gemini';
export type ModelCapability = 'text' | 'vision' | 'image';
export type ModelType = string;

export interface ModelInfo {
  id: ModelType;
  apiModelId: string;
  name: string;
  provider: ModelProvider;
  family: string;
  description?: string;
  capabilities: ModelCapability[];
  contextLength?: number;
}

export type AttachmentStatus = 'uploading' | 'processing' | 'ready' | 'error';

export interface Attachment {
  id: string;
  name: string;
  size: number;
  type: string;
  status?: AttachmentStatus;
  progress?: number;
  error?: string;
  extractedText?: string;
  chunks?: string[];
  previewUrl?: string;
  storagePath?: string;
  mimeType?: string;
  pageCount?: number;
  sheetNames?: string[];
  imageDataUrl?: string;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  model?: ModelType;
  isStreaming?: boolean;
  attachments?: Attachment[];
  imageUrl?: string;
}

export interface Conversation {
  id: string;
  title: string;
  pinned: boolean;
  archived?: boolean;
  temporary?: boolean;
  tags?: string[];
  createdAt: number;
  updatedAt: number;
  model: ModelType;
  messages: Message[];
}

export interface UserSettings {
  defaultModel: ModelType;
  favoriteModels: ModelType[];
  userName: string;
  customInstructions: {
    aboutUser: string;
    responseStyle: string;
  };
  soundEffects: boolean;
}

export type MemoryCategory = 'preference' | 'project' | 'business' | 'writing' | 'coding' | 'other';

export interface MemoryEntry {
  id: string;
  content: string;
  category: MemoryCategory;
  active: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface MemoryState {
  projectName: string;
  projectContext: string;
  memories: MemoryEntry[];
  updatedAt: number;
}
