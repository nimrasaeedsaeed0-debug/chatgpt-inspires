import { Message, ModelType, UserSettings } from './types';

export interface StreamCallbacks {
  onChunk: (chunk: string) => void;
  onComplete: (fullText: string) => void;
  onError: (error: Error) => void;
}

export interface ImageResult {
  imageUrl: string;
  text?: string;
  model?: string;
}

export async function streamAIChat(
  messages: Message[],
  model: ModelType,
  settings: UserSettings,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
) {
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages,
        model,
        settings,
      }),
      signal,
    });

    if (!response.ok) {
      const message = await readErrorMessage(response);
      throw new Error(message || `Chat request failed with status ${response.status}.`);
    }

    if (!response.body) {
      throw new Error('The chat response did not include a readable stream.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullText = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      if (!chunk) continue;

      fullText += chunk;
      callbacks.onChunk(chunk);
    }

    callbacks.onComplete(fullText);
  } catch (err: any) {
    if (err.name === 'AbortError') {
      callbacks.onError(new Error('Generation stopped.'));
      return;
    }

    callbacks.onError(err instanceof Error ? err : new Error('Unable to generate a response.'));
  }
}

export async function generateImage(
  prompt: string,
  model: ModelType,
  signal?: AbortSignal
): Promise<ImageResult> {
  const response = await fetch('/api/images', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, model }),
    signal,
  });

  if (!response.ok) {
    const message = await readErrorMessage(response);
    throw new Error(message || `Image generation failed with status ${response.status}.`);
  }

  const json = await response.json();
  if (!json.imageUrl) throw new Error('The image provider returned an empty image response.');
  return json;
}

async function readErrorMessage(response: Response) {
  const contentType = response.headers.get('Content-Type') || '';

  if (contentType.includes('application/json')) {
    const json = await response.json().catch(() => null);
    return json?.error || json?.message || '';
  }

  return response.text().catch(() => '');
}
