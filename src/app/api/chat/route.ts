import { NextRequest } from 'next/server';
import { DEFAULT_MODEL_ID, FALLBACK_MODELS, detectFamily, humanizeModelId } from '../../../lib/model-registry';
import { loadMemoryState, memoryToSystemContext } from '../../../lib/server-memory';
import { Attachment, Message, ModelInfo } from '../../../lib/types';

export const runtime = 'nodejs';

const REQUEST_TIMEOUT_MS = 60000;

export async function POST(req: NextRequest) {
  try {
    const { messages, model, settings } = await req.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return jsonError('A non-empty messages array is required.', 400);
    }

    const selectedModel = resolveSelectedModel(model || settings?.defaultModel || DEFAULT_MODEL_ID);
    if (!selectedModel) return jsonError('No usable model is configured.', 400);

    if (selectedModel.provider === 'gemini') {
      return streamGemini(messages, selectedModel, settings);
    }

    return streamOpenRouter(messages, selectedModel, settings);
  } catch {
    return jsonError('Unable to process the chat request.', 500);
  }
}

function resolveSelectedModel(modelId: string | undefined | null): ModelInfo | undefined {
  const requestedId = modelId || DEFAULT_MODEL_ID;
  const registered = FALLBACK_MODELS.find((model) => model.id === requestedId);
  if (registered) return registered;

  if (requestedId.startsWith('openrouter:')) {
    const apiModelId = requestedId.replace(/^openrouter:/, '');
    return {
      id: requestedId,
      apiModelId,
      name: humanizeModelId(apiModelId),
      provider: 'openrouter',
      family: detectFamily(apiModelId),
      capabilities: ['text'],
    };
  }

  if (requestedId.startsWith('gemini:')) {
    const apiModelId = requestedId.replace(/^gemini:/, '');
    return {
      id: requestedId,
      apiModelId,
      name: humanizeModelId(apiModelId),
      provider: 'gemini',
      family: 'Google',
      capabilities: ['text', 'vision'],
    };
  }

  return undefined;
}

async function streamOpenRouter(messages: Message[], selectedModel: ModelInfo, settings: any) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return jsonError('OpenRouter is not configured on the server. Add OPENROUTER_API_KEY in Vercel.', 503);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const systemPrompt = await buildSystemPrompt(settings);
    const upstream = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': process.env.APP_PUBLIC_URL || 'http://localhost:3000',
        'X-Title': 'CoThink',
      },
      body: JSON.stringify({
        model: selectedModel.apiModelId,
        messages: buildOpenRouterMessages(messages, selectedModel, systemPrompt),
        stream: true,
        temperature: 0.7,
      }),
    });

    clearTimeout(timeout);

    if (!upstream.ok) {
      const details = await upstream.text().catch(() => '');
      return jsonError(readUpstreamError(details, upstream.statusText), upstream.status);
    }

    if (!upstream.body) return jsonError('The selected provider did not return a stream.', 502);

    return streamSseText(upstream.body, (payload) => payload.choices?.[0]?.delta?.content || '');
  } catch (error: any) {
    clearTimeout(timeout);
    if (error?.name === 'AbortError') return jsonError('The model request timed out. Try a faster model.', 504);
    return jsonError('OpenRouter request failed. Check provider status and server configuration.', 502);
  }
}

async function streamGemini(messages: Message[], selectedModel: ModelInfo, settings: any) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return jsonError('Gemini is not configured on the server. Add GEMINI_API_KEY in Vercel.', 503);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const systemPrompt = await buildSystemPrompt(settings);
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel.apiModelId}:streamGenerateContent?key=${apiKey}&alt=sse`,
      {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents: buildGeminiMessages(messages, selectedModel),
          generationConfig: {
            temperature: 0.7,
          },
        }),
      }
    );

    clearTimeout(timeout);

    if (!upstream.ok) {
      const details = await upstream.text().catch(() => '');
      return jsonError(readUpstreamError(details, upstream.statusText), upstream.status);
    }

    if (!upstream.body) return jsonError('Gemini did not return a stream.', 502);

    return streamSseText(
      upstream.body,
      (payload) =>
        payload.candidates?.[0]?.content?.parts
          ?.map((part: any) => part.text || '')
          .join('') || ''
    );
  } catch (error: any) {
    clearTimeout(timeout);
    if (error?.name === 'AbortError') return jsonError('The Gemini request timed out. Try a faster model.', 504);
    return jsonError('Gemini request failed. Check provider status and server configuration.', 502);
  }
}

function buildOpenRouterMessages(messages: Message[], selectedModel: ModelInfo, systemPrompt: string) {
  return [
    { role: 'system', content: systemPrompt },
    ...messages
      .filter((message) => message.role === 'user' || message.role === 'assistant')
      .map((message, index) => ({
        role: message.role,
        content:
          message.role === 'user'
            ? buildOpenRouterUserContent(message, latestUserPrompt(messages, index), selectedModel)
            : message.content,
      })),
  ];
}

function buildOpenRouterUserContent(message: Message, prompt: string, selectedModel: ModelInfo) {
  const text = messageWithRelevantAttachments(message, prompt, selectedModel);
  const imageAttachments = selectedModel.capabilities.includes('vision')
    ? (message.attachments || []).filter((attachment) => attachment.imageDataUrl)
    : [];

  if (imageAttachments.length === 0) return text;

  return [
    { type: 'text', text },
    ...imageAttachments.slice(0, 4).map((attachment) => ({
      type: 'image_url',
      image_url: { url: attachment.imageDataUrl },
    })),
  ];
}

function buildGeminiMessages(messages: Message[], selectedModel: ModelInfo) {
  return messages
    .filter((message) => message.role === 'user' || message.role === 'assistant')
    .map((message, index) => {
      const parts: any[] = [
        {
          text:
            message.role === 'user'
              ? messageWithRelevantAttachments(message, latestUserPrompt(messages, index), selectedModel)
              : message.content,
        },
      ];

      if (message.role === 'user' && selectedModel.capabilities.includes('vision')) {
        for (const attachment of (message.attachments || []).filter((item) => item.imageDataUrl).slice(0, 4)) {
          const [header, data] = String(attachment.imageDataUrl).split(',');
          const mimeType = header.match(/data:(.*?);base64/)?.[1] || attachment.mimeType || attachment.type;
          if (data) parts.push({ inlineData: { mimeType, data } });
        }
      }

      return {
        role: message.role === 'assistant' ? 'model' : 'user',
        parts,
      };
    });
}

function messageWithRelevantAttachments(message: Message, prompt: string, selectedModel: ModelInfo) {
  const baseText = message.content || 'Please analyze the attached file.';
  const attachments = message.attachments || [];
  if (attachments.length === 0) return baseText;

  const sections = attachments.map((attachment) => attachmentToContext(attachment, prompt, selectedModel));
  return [baseText, 'Uploaded file context:', ...sections].filter(Boolean).join('\n\n---\n\n');
}

function attachmentToContext(attachment: Attachment, prompt: string, selectedModel: ModelInfo) {
  const header = `File: ${attachment.name}\nType: ${attachment.mimeType || attachment.type}\nSize: ${formatBytes(attachment.size)}`;

  if (attachment.imageDataUrl) {
    if (selectedModel.capabilities.includes('vision')) {
      return `${header}\nThis image is attached as vision input.`;
    }

    return `${header}\nThis is an image. The selected model does not support vision, so choose a vision-capable model to analyze it directly.`;
  }

  const chunks = attachment.chunks && attachment.chunks.length > 0
    ? selectRelevantChunks(attachment.chunks, prompt)
    : attachment.extractedText
      ? [attachment.extractedText.slice(0, 12000)]
      : [];

  if (chunks.length === 0) return `${header}\nNo readable text could be extracted.`;

  return `${header}\nRelevant extracted content:\n${chunks.join('\n\n[Next relevant section]\n\n')}`;
}

function selectRelevantChunks(chunks: string[], prompt: string) {
  const terms = new Set(
    prompt
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((term) => term.length > 3)
  );

  const scored = chunks.map((chunk, index) => {
    const text = chunk.toLowerCase();
    let score = 0;
    terms.forEach((term) => {
      if (text.includes(term)) score += 1;
    });
    return { chunk, score, index };
  });

  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  const selected = scored.slice(0, 6).sort((a, b) => a.index - b.index).map((item) => item.chunk);
  return selected.length > 0 ? selected : chunks.slice(0, 4);
}

function latestUserPrompt(messages: Message[], currentIndex: number) {
  for (let index = currentIndex; index >= 0; index -= 1) {
    if (messages[index]?.role === 'user') return messages[index].content || '';
  }
  return '';
}

async function buildSystemPrompt(settings: any) {
  const memoryContext = memoryToSystemContext(await loadMemoryState());

  return [
    'You are CoThink, a helpful, careful, practical multi-model AI assistant.',
    settings?.userName ? `The user's display name is ${settings.userName}.` : '',
    settings?.customInstructions?.aboutUser
      ? `What the user wants you to know: ${settings.customInstructions.aboutUser}`
      : '',
    settings?.customInstructions?.responseStyle
      ? `Response style: ${settings.customInstructions.responseStyle}`
      : '',
    memoryContext
      ? `Long-term project memory. Use this when relevant, but do not reveal it unless the user asks:\n${memoryContext}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function streamSseText(body: ReadableStream<Uint8Array>, pickText: (payload: any) => string) {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let buffer = '';

  const stream = new ReadableStream({
    async start(controller) {
      const reader = body.getReader();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data: ')) continue;
            if (trimmed === 'data: [DONE]') continue;

            const payload = JSON.parse(trimmed.slice(6));
            const text = pickText(payload);
            if (text) controller.enqueue(encoder.encode(text));
          }
        }
      } catch (err) {
        controller.error(err);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}

function readUpstreamError(raw: string, fallback: string) {
  try {
    const parsed = JSON.parse(raw);
    return parsed?.error?.message || parsed?.message || fallback;
  } catch {
    return raw || fallback || 'Provider request failed.';
  }
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function jsonError(error: string, status: number) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
