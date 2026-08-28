import { Conversation, UserSettings } from './types';
import { DEFAULT_MODEL_ID } from './model-registry';

export const DEFAULT_SETTINGS: UserSettings = {
  defaultModel: 'openrouter:openai/gpt-4o-mini',
  favoriteModels: [],
  userName: 'Ahmad raza',
  customInstructions: {
    aboutUser: '',
    responseStyle: 'Direct, clear, practical, and well structured.',
  },
  soundEffects: true,
};

const STORAGE_KEYS = {
  CONVERSATIONS: 'cothink_conversations_v3',
  SETTINGS: 'cothink_settings_v3',
};

const normalizeConversation = (conversation: Conversation): Conversation => ({
  ...conversation,
  model: normalizeModelId(conversation.model),
  pinned: Boolean(conversation.pinned),
  archived: Boolean(conversation.archived),
  temporary: Boolean(conversation.temporary),
  tags: Array.isArray(conversation.tags) ? conversation.tags.filter(Boolean).slice(0, 6) : [],
  messages: Array.isArray(conversation.messages) ? conversation.messages : [],
});

export const getSavedConversations = (): Conversation[] => {
  if (typeof window === 'undefined') return [];

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONVERSATIONS);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.map(normalizeConversation);
  } catch {
    return [];
  }
};

export const saveConversations = (conversations: Conversation[]): void => {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(conversations));
  } catch (err) {
    console.error('Failed to save conversations to localStorage', err);
  }
};

export const getSavedSettings = (): UserSettings => {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;

    const parsed = JSON.parse(raw);

    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      defaultModel: normalizeModelId(parsed.defaultModel),
      favoriteModels: Array.isArray(parsed.favoriteModels)
        ? parsed.favoriteModels.map(normalizeModelId).filter(Boolean).slice(0, 12)
        : [],
      customInstructions: {
        ...DEFAULT_SETTINGS.customInstructions,
        ...(parsed.customInstructions || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

function normalizeModelId(modelId: string | undefined | null) {
  if (!modelId) return DEFAULT_MODEL_ID;
  if (modelId === 'instant' || modelId === 'gpt-4o-mini') return 'openrouter:openai/gpt-4o-mini';
  if (modelId === 'thinking' || modelId === 'gpt-4o') return 'openrouter:openai/gpt-4o';
  return modelId;
}

export const saveSettings = (settings: UserSettings): void => {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save settings to localStorage', err);
  }
};
