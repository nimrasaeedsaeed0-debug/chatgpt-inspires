import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

interface IncomingAttachment {
  name?: string;
  content?: string;
}

const MODEL_MAP: Record<string, string> = {
  instant: process.env.OPENAI_MODEL_INSTANT || process.env.OPENAI_MODEL || 'gpt-4o-mini',
  thinking: process.env.OPENAI_MODEL_THINKING || process.env.OPENAI_MODEL || 'gpt-4o',
  'gpt-4o': process.env.OPENAI_MODEL_GPT4O || process.env.OPENAI_MODEL || 'gpt-4o',
  'gpt-4o-mini': process.env.OPENAI_MODEL_GPT4O_MINI || process.env.OPENAI_MODEL || 'gpt-4o-mini',
};

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return jsonError(
        'OPENAI_API_KEY is not configured on the server. Add it in Vercel Project Settings > Environment Variables.',
        503
      );
    }

    const { messages, model, settings } = await req.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return jsonError('A non-empty messages array is required.', 400);
    }

    const modelName = MODEL_MAP[model] || MODEL_MAP.instant;
    const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
    const upstreamMessages = buildMessages(messages, settings);

    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelName,
        messages: upstreamMessages,
        stream: true,
        temperature: 0.7,
      }),
    });

    if (!upstream.ok) {
      const details = await upstream.text().catch(() => '');
      return jsonError(readUpstreamError(details, upstream.statusText), upstream.status);
    }

    if (!upstream.body) {
      return jsonError('The OpenAI API did not return a stream.', 502);
    }

    return streamOpenAIResponse(upstream.body);
  } catch {
    return jsonError('Unable to process the chat request.', 500);
  }
}

function buildMessages(messages: any[], settings: any) {
  const system = [
    'You are ChatGPT, a helpful, careful, practical AI assistant.',
    settings?.userName ? `The user's display name is ${settings.userName}.` : '',
    settings?.customInstructions?.aboutUser
      ? `What the user wants you to know: ${settings.customInstructions.aboutUser}`
      : '',
    settings?.customInstructions?.responseStyle
      ? `Response style: ${settings.customInstructions.responseStyle}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  return [
    { role: 'system', content: system },
    ...messages
      .filter((message) => message?.role === 'user' || message?.role === 'assistant')
      .map((message) => ({
        role: message.role,
        content: messageContentWithAttachments(message),
      })),
  ];
}

function messageContentWithAttachments(message: any) {
  const content = typeof message.content === 'string' ? message.content : '';
  const attachments = Array.isArray(message.attachments) ? message.attachments : [];
  const readableAttachments = attachments
    .filter(
      (attachment: IncomingAttachment) =>
        typeof attachment.content === 'string' && attachment.content.trim()
    )
    .map(
      (attachment: IncomingAttachment) =>
        `File: ${attachment.name || 'attachment'}\n${String(attachment.content).slice(0, 12000)}`
    );

  if (readableAttachments.length === 0) return content || 'Please review the attached file.';

  return [content, 'Attached text files:', ...readableAttachments].filter(Boolean).join('\n\n---\n\n');
}

function streamOpenAIResponse(body: ReadableStream<Uint8Array>) {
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
            const delta = payload.choices?.[0]?.delta?.content || '';

            if (delta) {
              controller.enqueue(encoder.encode(delta));
            }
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
    return raw || fallback || 'OpenAI API request failed.';
  }
}

function jsonError(error: string, status: number) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
