import { createClient } from '@supabase/supabase-js';
import { MemoryCategory, MemoryEntry, MemoryState } from './types';

export const DEFAULT_MEMORY_STATE: MemoryState = {
  projectName: 'CoThink workspace',
  projectContext: '',
  memories: [],
  updatedAt: 0,
};

const VALID_CATEGORIES: MemoryCategory[] = [
  'preference',
  'project',
  'business',
  'writing',
  'coding',
  'other',
];

const MAX_PROJECT_NAME = 80;
const MAX_PROJECT_CONTEXT = 5000;
const MAX_MEMORY_CONTENT = 900;
const MAX_MEMORIES = 80;

export function isMemoryConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function loadMemoryState(): Promise<MemoryState> {
  if (!isMemoryConfigured()) return DEFAULT_MEMORY_STATE;

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.storage.from(memoryBucket()).download(memoryPath());

    if (error || !data) return DEFAULT_MEMORY_STATE;

    const parsed = JSON.parse(await data.text());
    return sanitizeMemoryState(parsed);
  } catch {
    return DEFAULT_MEMORY_STATE;
  }
}

export async function saveMemoryState(input: unknown): Promise<MemoryState> {
  if (!isMemoryConfigured()) {
    throw new Error('Supabase memory storage is not configured on the server.');
  }

  const state = sanitizeMemoryState(input);
  const savedState: MemoryState = {
    ...state,
    updatedAt: Date.now(),
  };

  const supabase = getSupabaseClient();
  const { error } = await supabase.storage.from(memoryBucket()).upload(
    memoryPath(),
    Buffer.from(JSON.stringify(savedState, null, 2)),
    {
      contentType: 'application/json',
      upsert: true,
    }
  );

  if (error) {
    throw new Error('Could not save memory. Check the Supabase bucket and service-role permissions.');
  }

  return savedState;
}

export function memoryToSystemContext(memory: MemoryState) {
  const sections: string[] = [];

  if (memory.projectName.trim() || memory.projectContext.trim()) {
    sections.push(
      [
        'Current saved project context:',
        memory.projectName.trim() ? `Project: ${memory.projectName.trim()}` : '',
        memory.projectContext.trim() ? memory.projectContext.trim() : '',
      ]
        .filter(Boolean)
        .join('\n')
    );
  }

  const activeMemories = memory.memories
    .filter((entry) => entry.active && entry.content.trim())
    .slice(0, 30);

  if (activeMemories.length > 0) {
    sections.push(
      [
        'Saved active memories to respect when relevant:',
        ...activeMemories.map((entry) => `- [${entry.category}] ${entry.content.trim()}`),
      ].join('\n')
    );
  }

  return sections.join('\n\n');
}

function sanitizeMemoryState(input: any): MemoryState {
  const memories = Array.isArray(input?.memories)
    ? input.memories.slice(0, MAX_MEMORIES).map(sanitizeMemoryEntry).filter(Boolean)
    : [];

  return {
    projectName: cleanText(input?.projectName || DEFAULT_MEMORY_STATE.projectName, MAX_PROJECT_NAME),
    projectContext: cleanText(input?.projectContext || '', MAX_PROJECT_CONTEXT),
    memories: memories as MemoryEntry[],
    updatedAt: Number.isFinite(input?.updatedAt) ? Number(input.updatedAt) : 0,
  };
}

function sanitizeMemoryEntry(input: any): MemoryEntry | null {
  const content = cleanText(input?.content || '', MAX_MEMORY_CONTENT);
  if (!content) return null;

  const category = VALID_CATEGORIES.includes(input?.category) ? input.category : 'other';
  const now = Date.now();

  return {
    id: typeof input?.id === 'string' && input.id.length <= 80 ? input.id : crypto.randomUUID(),
    content,
    category,
    active: input?.active !== false,
    createdAt: Number.isFinite(input?.createdAt) ? Number(input.createdAt) : now,
    updatedAt: Number.isFinite(input?.updatedAt) ? Number(input.updatedAt) : now,
  };
}

function cleanText(value: unknown, maxLength: number) {
  return String(value || '')
    .replace(/\u0000/g, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, maxLength);
}

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error('Supabase is not configured.');
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function memoryBucket() {
  return process.env.COTHINK_MEMORY_BUCKET || process.env.SUPABASE_STORAGE_BUCKET || 'cothink-uploads';
}

function memoryPath() {
  return process.env.COTHINK_MEMORY_PATH || 'state/default-workspace/memory.json';
}
