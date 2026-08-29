import { ModelCapability, ModelInfo, ModelProvider } from './types';

export const DEFAULT_MODEL_ID = 'openrouter:openai/gpt-4o-mini';
export const DEFAULT_IMAGE_MODEL_ID = 'openrouter:google/gemini-2.5-flash-image';

export const PROVIDER_LABELS: Record<ModelProvider, string> = {
  openrouter: 'OpenRouter',
  gemini: 'Google Gemini',
};

export const FAMILY_ORDER = [
  'OpenAI',
  'Anthropic',
  'Google',
  'Meta',
  'DeepSeek',
  'Mistral',
  'Qwen',
  'xAI',
  'Image',
  'Other',
];

type OpenRouterSeed = [string, string, string, ModelCapability[], number];

const openRouterSeeds: OpenRouterSeed[] = [
  ['openai/gpt-4o-mini', 'GPT-4o mini', 'OpenAI', ['text', 'vision'], 128000],
  ['openai/gpt-4o', 'GPT-4o', 'OpenAI', ['text', 'vision'], 128000],
  ['openai/gpt-4.1', 'GPT-4.1', 'OpenAI', ['text', 'vision'], 1047576],
  ['openai/gpt-4.1-mini', 'GPT-4.1 mini', 'OpenAI', ['text', 'vision'], 1047576],
  ['openai/gpt-4.1-nano', 'GPT-4.1 nano', 'OpenAI', ['text', 'vision'], 1047576],
  ['openai/o4-mini', 'o4 mini', 'OpenAI', ['text', 'vision'], 200000],
  ['openai/o3-mini', 'o3 mini', 'OpenAI', ['text'], 200000],
  ['openai/gpt-5-image-mini', 'GPT-5 Image Mini', 'Image', ['text', 'vision', 'image'], 128000],
  ['google/gemini-2.5-flash-image', 'Gemini 2.5 Flash Image', 'Google', ['text', 'vision', 'image'], 32768],
  ['anthropic/claude-3.5-sonnet', 'Claude 3.5 Sonnet', 'Anthropic', ['text', 'vision'], 200000],
  ['anthropic/claude-3.7-sonnet', 'Claude 3.7 Sonnet', 'Anthropic', ['text', 'vision'], 200000],
  ['anthropic/claude-sonnet-4', 'Claude Sonnet 4', 'Anthropic', ['text', 'vision'], 200000],
  ['anthropic/claude-opus-4', 'Claude Opus 4', 'Anthropic', ['text', 'vision'], 200000],
  ['anthropic/claude-3-haiku', 'Claude 3 Haiku', 'Anthropic', ['text', 'vision'], 200000],
  ['google/gemini-2.5-pro', 'Gemini 2.5 Pro', 'Google', ['text', 'vision'], 1048576],
  ['google/gemini-2.5-flash', 'Gemini 2.5 Flash', 'Google', ['text', 'vision'], 1048576],
  ['google/gemini-2.0-flash-001', 'Gemini 2.0 Flash', 'Google', ['text', 'vision'], 1048576],
  ['google/gemini-flash-1.5', 'Gemini 1.5 Flash', 'Google', ['text', 'vision'], 1048576],
  ['google/gemini-pro-1.5', 'Gemini 1.5 Pro', 'Google', ['text', 'vision'], 2097152],
  ['meta-llama/llama-4-maverick', 'Llama 4 Maverick', 'Meta', ['text', 'vision'], 1048576],
  ['meta-llama/llama-4-scout', 'Llama 4 Scout', 'Meta', ['text', 'vision'], 1048576],
  ['meta-llama/llama-3.3-70b-instruct', 'Llama 3.3 70B Instruct', 'Meta', ['text'], 131072],
  ['meta-llama/llama-3.1-405b-instruct', 'Llama 3.1 405B Instruct', 'Meta', ['text'], 131072],
  ['meta-llama/llama-3.1-70b-instruct', 'Llama 3.1 70B Instruct', 'Meta', ['text'], 131072],
  ['meta-llama/llama-3.1-8b-instruct', 'Llama 3.1 8B Instruct', 'Meta', ['text'], 131072],
  ['deepseek/deepseek-chat-v3-0324', 'DeepSeek Chat V3', 'DeepSeek', ['text'], 64000],
  ['deepseek/deepseek-r1', 'DeepSeek R1', 'DeepSeek', ['text'], 64000],
  ['deepseek/deepseek-r1-distill-llama-70b', 'DeepSeek R1 Distill Llama 70B', 'DeepSeek', ['text'], 131072],
  ['deepseek/deepseek-r1-distill-qwen-32b', 'DeepSeek R1 Distill Qwen 32B', 'DeepSeek', ['text'], 131072],
  ['mistralai/mistral-large', 'Mistral Large', 'Mistral', ['text'], 128000],
  ['mistralai/mistral-small-3.1-24b-instruct', 'Mistral Small 3.1 24B', 'Mistral', ['text', 'vision'], 128000],
  ['mistralai/mixtral-8x22b-instruct', 'Mixtral 8x22B Instruct', 'Mistral', ['text'], 64000],
  ['mistralai/mixtral-8x7b-instruct', 'Mixtral 8x7B Instruct', 'Mistral', ['text'], 32768],
  ['qwen/qwen-2.5-72b-instruct', 'Qwen 2.5 72B Instruct', 'Qwen', ['text'], 32768],
  ['qwen/qwen-2.5-32b-instruct', 'Qwen 2.5 32B Instruct', 'Qwen', ['text'], 32768],
  ['qwen/qwen-2.5-coder-32b-instruct', 'Qwen 2.5 Coder 32B', 'Qwen', ['text'], 32768],
  ['qwen/qwq-32b', 'QwQ 32B', 'Qwen', ['text'], 32768],
  ['qwen/qwen-vl-plus', 'Qwen VL Plus', 'Qwen', ['text', 'vision'], 32768],
  ['x-ai/grok-3', 'Grok 3', 'xAI', ['text'], 131072],
  ['x-ai/grok-3-mini', 'Grok 3 Mini', 'xAI', ['text'], 131072],
  ['x-ai/grok-2-vision-1212', 'Grok 2 Vision', 'xAI', ['text', 'vision'], 32768],
  ['cohere/command-r-plus', 'Command R Plus', 'Other', ['text'], 128000],
  ['cohere/command-r', 'Command R', 'Other', ['text'], 128000],
  ['perplexity/sonar', 'Sonar', 'Other', ['text'], 127000],
  ['perplexity/sonar-pro', 'Sonar Pro', 'Other', ['text'], 200000],
  ['nousresearch/hermes-3-llama-3.1-405b', 'Hermes 3 Llama 405B', 'Other', ['text'], 131072],
  ['01-ai/yi-large', 'Yi Large', 'Other', ['text'], 32768],
  ['ai21/jamba-1.5-large', 'Jamba 1.5 Large', 'Other', ['text'], 256000],
  ['ai21/jamba-1.5-mini', 'Jamba 1.5 Mini', 'Other', ['text'], 256000],
  ['nvidia/llama-3.1-nemotron-70b-instruct', 'Nemotron 70B Instruct', 'Other', ['text'], 131072],
  ['amazon/nova-pro-v1', 'Amazon Nova Pro', 'Other', ['text', 'vision'], 300000],
  ['amazon/nova-lite-v1', 'Amazon Nova Lite', 'Other', ['text', 'vision'], 300000],
  ['rekaai/reka-flash-3', 'Reka Flash 3', 'Other', ['text'], 128000],
  ['minimax/minimax-01', 'MiniMax 01', 'Other', ['text'], 1000000],
];

const openRouterModels: ModelInfo[] = openRouterSeeds.map(([apiModelId, name, family, capabilities, contextLength]) => ({
  id: `openrouter:${apiModelId}`,
  apiModelId,
  name,
  provider: 'openrouter' as const,
  family,
  capabilities,
  contextLength,
}));

export const FALLBACK_MODELS: ModelInfo[] = openRouterModels;

export function normalizeOpenRouterModel(model: any): ModelInfo {
  const apiModelId = String(model.id || '');
  const family = detectFamily(apiModelId);
  const architecture = model.architecture || {};
  const input = Array.isArray(architecture.input_modalities) ? architecture.input_modalities : [];
  const output = Array.isArray(architecture.output_modalities) ? architecture.output_modalities : [];
  const capabilities: ModelInfo['capabilities'] = ['text'];

  if (input.includes('image')) capabilities.push('vision');
  if (output.includes('image')) capabilities.push('image');

  return {
    id: `openrouter:${apiModelId}`,
    apiModelId,
    name: model.name || humanizeModelId(apiModelId),
    provider: 'openrouter',
    family,
    description: model.description,
    capabilities: Array.from(new Set(capabilities)),
    contextLength: model.context_length,
  };
}

export function normalizeGeminiModel(model: any): ModelInfo | null {
  const rawName = String(model.name || '');
  const apiModelId = rawName.replace(/^models\//, '');
  const methods = Array.isArray(model.supportedGenerationMethods) ? model.supportedGenerationMethods : [];

  if (!apiModelId || !methods.includes('generateContent')) return null;

  return {
    id: `gemini:${apiModelId}`,
    apiModelId,
    name: model.displayName || humanizeModelId(apiModelId),
    provider: 'gemini',
    family: 'Google',
    description: model.description,
    capabilities: ['text', 'vision'],
    contextLength: model.inputTokenLimit,
  };
}

export function findModel(models: ModelInfo[], modelId: string | undefined | null) {
  return models.find((model) => model.id === modelId) || models.find((model) => model.id === DEFAULT_MODEL_ID) || models[0];
}

export function detectFamily(apiModelId: string) {
  const id = apiModelId.toLowerCase();
  if (id.startsWith('openai/')) return id.includes('image') ? 'Image' : 'OpenAI';
  if (id.startsWith('anthropic/')) return 'Anthropic';
  if (id.startsWith('google/')) return 'Google';
  if (id.startsWith('meta-llama/')) return 'Meta';
  if (id.startsWith('deepseek/')) return 'DeepSeek';
  if (id.startsWith('mistralai/')) return 'Mistral';
  if (id.startsWith('qwen/')) return 'Qwen';
  if (id.startsWith('x-ai/')) return 'xAI';
  return 'Other';
}

export function humanizeModelId(apiModelId: string) {
  return apiModelId
    .split('/')
    .pop()!
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}
