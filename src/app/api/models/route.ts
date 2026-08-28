import { FALLBACK_MODELS, normalizeGeminiModel, normalizeOpenRouterModel } from '../../../lib/model-registry';
import { ModelInfo } from '../../../lib/types';

export const runtime = 'nodejs';

export async function GET() {
  const errors: string[] = [];
  const models: ModelInfo[] = [];

  if (process.env.OPENROUTER_API_KEY) {
    try {
      const openRouterModels = await fetchOpenRouterModels();
      models.push(...openRouterModels);
    } catch {
      errors.push('OpenRouter models could not be refreshed. Showing the server-routable fallback registry.');
      models.push(...FALLBACK_MODELS);
    }
  } else {
    errors.push('OpenRouter is not configured. Add OPENROUTER_API_KEY to enable multi-model chat.');
  }

  if (process.env.GEMINI_API_KEY) {
    try {
      const geminiModels = await fetchGeminiModels();
      models.push(...dedupeGeminiModels(geminiModels, models));
    } catch {
      errors.push('Gemini models could not be loaded. Check GEMINI_API_KEY and Google API access.');
    }
  }

  const usableModels = dedupeById(models)
    .filter((model) => model.capabilities.includes('text') || model.capabilities.includes('image'))
    .sort((a, b) => a.family.localeCompare(b.family) || a.name.localeCompare(b.name));

  return Response.json({
    models: usableModels,
    errors,
    configured: {
      openrouter: Boolean(process.env.OPENROUTER_API_KEY),
      gemini: Boolean(process.env.GEMINI_API_KEY),
      supabase: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
    },
  });
}

async function fetchOpenRouterModels() {
  const response = await fetch('https://openrouter.ai/api/v1/models', {
    headers: process.env.OPENROUTER_API_KEY
      ? { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` }
      : undefined,
    next: { revalidate: 3600 },
  });

  if (!response.ok) throw new Error('OpenRouter model list failed.');

  const json = await response.json();
  const data = Array.isArray(json.data) ? json.data : [];
  const normalized = data.map(normalizeOpenRouterModel).filter((model: ModelInfo) => model.apiModelId);

  return normalized.length >= 20 ? normalized : FALLBACK_MODELS;
}

async function fetchGeminiModels() {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`,
    { next: { revalidate: 3600 } }
  );

  if (!response.ok) throw new Error('Gemini model list failed.');

  const json = await response.json();
  const data = Array.isArray(json.models) ? json.models : [];

  return data.map(normalizeGeminiModel).filter(Boolean) as ModelInfo[];
}

function dedupeGeminiModels(geminiModels: ModelInfo[], existingModels: ModelInfo[]) {
  const existingNames = new Set(
    existingModels
      .filter((model) => model.family === 'Google')
      .map((model) => model.name.toLowerCase().replace(/\s+/g, ''))
  );

  return geminiModels.filter((model) => {
    const normalizedName = model.name.toLowerCase().replace(/\s+/g, '');
    return !existingNames.has(normalizedName);
  });
}

function dedupeById(models: ModelInfo[]) {
  const seen = new Set<string>();
  return models.filter((model) => {
    if (seen.has(model.id)) return false;
    seen.add(model.id);
    return true;
  });
}
