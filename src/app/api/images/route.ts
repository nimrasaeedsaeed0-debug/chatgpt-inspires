import { NextRequest } from 'next/server';
import { DEFAULT_IMAGE_MODEL_ID } from '../../../lib/model-registry';

export const runtime = 'nodejs';

const REQUEST_TIMEOUT_MS = 90000;

export async function POST(req: NextRequest) {
  try {
    const { prompt, model } = await req.json();
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return jsonError('Image generation needs OPENROUTER_API_KEY configured on the server.', 503);
    }

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return jsonError('A prompt is required for image generation.', 400);
    }

    const modelId = typeof model === 'string' && model.startsWith('openrouter:')
      ? model.replace(/^openrouter:/, '')
      : DEFAULT_IMAGE_MODEL_ID.replace(/^openrouter:/, '');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': process.env.APP_PUBLIC_URL || 'http://localhost:3000',
        'X-Title': 'CoThink',
      },
      body: JSON.stringify({
        model: modelId,
        messages: [
          {
            role: 'user',
            content: `Generate one high-quality image from this prompt. Return the image itself, not only a text description.\n\n${prompt.trim()}`,
          },
        ],
        modalities: ['image', 'text'],
      }),
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const details = await response.text().catch(() => '');
      return jsonError(readUpstreamError(details, response.statusText), response.status);
    }

    const json = await response.json();
    const message = json.choices?.[0]?.message;
    const imageUrl =
      message?.images?.[0]?.image_url?.url ||
      message?.images?.[0]?.url ||
      extractDataImage(message?.content || '');

    if (!imageUrl) {
      return jsonError(
        'The provider responded, but did not return an image. Choose an image-capable model or check OpenRouter image support for this account.',
        502
      );
    }

    return Response.json({
      imageUrl,
      model: modelId,
      text: typeof message?.content === 'string' ? message.content : '',
    });
  } catch (error: any) {
    if (error?.name === 'AbortError') {
      return jsonError('Image generation timed out. Try a shorter prompt or another image model.', 504);
    }

    return jsonError('Unable to generate the image.', 500);
  }
}

function extractDataImage(content: string) {
  const markdownMatch = content.match(/!\[[^\]]*]\((data:image\/[^)]+)\)/);
  if (markdownMatch) return markdownMatch[1];

  const rawMatch = content.match(/data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+/);
  return rawMatch?.[0] || '';
}

function readUpstreamError(raw: string, fallback: string) {
  try {
    const parsed = JSON.parse(raw);
    return parsed?.error?.message || parsed?.message || fallback;
  } catch {
    return raw || fallback || 'Image provider request failed.';
  }
}

function jsonError(error: string, status: number) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
