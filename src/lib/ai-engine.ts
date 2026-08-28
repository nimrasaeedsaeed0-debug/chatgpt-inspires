import { Message, ModelType, UserSettings } from './types';

export interface StreamCallbacks {
  onThought?: (thought: string) => void;
  onChunk: (chunk: string) => void;
  onComplete: (fullText: string, thought?: string) => void;
  onError: (error: Error) => void;
}

export async function streamAIChat(
  messages: Message[],
  model: ModelType,
  settings: UserSettings,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
) {
  const lastUserMessage = messages[messages.length - 1]?.content || '';

  // If user configured an external API key or chose non-mock provider
  if (settings.apiProvider === 'openai' && settings.apiKey) {
    return handleOpenAIStream(messages, model, settings, callbacks, signal);
  } else if (settings.apiProvider === 'gemini' && settings.geminiApiKey) {
    return handleGeminiStream(messages, model, settings, callbacks, signal);
  }

  // Check if backend API route is available on Vercel
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages,
        model,
        settings,
      }),
      signal,
    });

    if (res.ok && res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';
      let thought = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        
        // Check for thought markers
        if (chunk.includes('__THOUGHT__')) {
          const parts = chunk.split('__THOUGHT__');
          thought += parts[1] || '';
          callbacks.onThought?.(thought);
        } else {
          fullText += chunk;
          callbacks.onChunk(chunk);
        }
      }

      callbacks.onComplete(fullText, thought);
      return;
    }
  } catch (err: any) {
    if (err.name === 'AbortError') {
      callbacks.onError(new Error('Generation cancelled'));
      return;
    }
    // Fall back to client-side smart simulator
  }

  // Fallback to rich, intelligent simulated AI responses
  return handleSimulatedStream(lastUserMessage, model, settings, callbacks, signal);
}

async function handleOpenAIStream(
  messages: Message[],
  model: ModelType,
  settings: UserSettings,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
) {
  try {
    const modelName = model === 'thinking' ? 'gpt-5.6-sol' : model === 'gpt-4o' ? 'gpt-4o' : 'gpt-5.6-luna';
    const baseUrl = settings.customBaseUrl || 'https://api.openai.com/v1';

    const systemPrompt = `You are ChatGPT, a large language model trained by OpenAI. 
Current User: ${settings.userName || 'User'}
User background: ${settings.customInstructions?.aboutUser || 'None'}
Response style instructions: ${settings.customInstructions?.responseStyle || 'Direct, clear, and structured.'}`;

    const formattedMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ];

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey}`,
      },
      body: JSON.stringify({
        model: modelName,
        messages: formattedMessages,
        stream: true,
        ...(model === 'thinking' ? { reasoning_effort: 'high' } : { temperature: 0.7 }),
      }),
      signal,
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      throw new Error(errJson.error?.message || `API Error: ${response.status} ${response.statusText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No readable stream');

    const decoder = new TextDecoder();
    let fullText = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const lines = decoder.decode(value).split('\n');
      for (const line of lines) {
        if (line.startsWith('data: ') && line !== 'data: [DONE]') {
          try {
            const data = JSON.parse(line.slice(6));
            const delta = data.choices[0]?.delta?.content || '';
            if (delta) {
              fullText += delta;
              callbacks.onChunk(delta);
            }
          } catch {
            // Ignore parse errors on partial stream chunks
          }
        }
      }
    }

    callbacks.onComplete(fullText);
  } catch (error: any) {
    if (error.name === 'AbortError') {
      callbacks.onError(new Error('Generation stopped by user'));
    } else {
      callbacks.onError(error);
    }
  }
}

async function handleGeminiStream(
  messages: Message[],
  model: ModelType,
  settings: UserSettings,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
) {
  try {
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:streamGenerateContent?key=${settings.geminiApiKey}&alt=sse`;

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const response = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents }),
      signal,
    });

    if (!response.ok) {
      throw new Error(`Gemini API Error: ${response.statusText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No stream');

    const decoder = new TextDecoder();
    let fullText = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunkStr = decoder.decode(value);
      const lines = chunkStr.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
            if (text) {
              fullText += text;
              callbacks.onChunk(text);
            }
          } catch {
            // ignore partial JSON parse errors
          }
        }
      }
    }

    callbacks.onComplete(fullText);
  } catch (err: any) {
    callbacks.onError(err);
  }
}

async function handleSimulatedStream(
  prompt: string,
  model: ModelType,
  settings: UserSettings,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
) {
  const p = prompt.toLowerCase();
  let thought = '';
  let fullResponse = '';

  if (model === 'thinking') {
    thought = `Thinking Process:
1. Analyzing prompt intent: "${prompt}"
2. Breaking down domain constraints (Architecture, UX, E-commerce, Performance).
3. Structuring clear actionable insights and clean code syntax.
4. Formulating step-by-step verified recommendations.`;
    callbacks.onThought?.(thought);
    await new Promise((r) => setTimeout(r, 600));
  }

  // Rich response library based on user intent
  if (p.includes('lesson') || p.includes('tech-product store') || p.includes('tech product')) {
    fullResponse = `### 🚀 Weekly Tech-Product Store Lesson: Optimizing the Hero Conversion Funnel

Running a successful consumer tech store requires building immediate trust around product specs and reliability. Here is this week's short tactical lesson:

---

#### 📌 The Rule of Three Specs Above-the-Fold
When buyers land on a technical gadget or accessory page, 80% of purchase drop-offs occur because the technical specifications are either **too vague** or **buried in large paragraphs**.

**The Fix:**
1. **Highlight the Top 3 "Hero Differentiators"** as bullet badges right next to the buy button (e.g., ⚡ *30W GaN Fast Charge*, 🔋 *18-Hour Battery Life*, 🛡️ *Aircraft-Grade Aluminum Body*).
2. **Dynamic Compatibility Check:** Add an interactive selector for devices (e.g., *"Select your phone model to verify fit"*).
3. **Frictionless Social Proof:** Display genuine unboxing GIFs showing port alignment and physical build feel.

\`\`\`html
<!-- Example: High-Converting Spec Badge Component -->
<div class="flex items-center gap-3 p-3 bg-zinc-900 border border-zinc-700 rounded-lg">
  <span class="text-emerald-400 font-semibold">⚡ Ultra-Fast 65W PD</span>
  <span class="text-zinc-400 text-xs">Charges iPhone 15 to 60% in 25 mins</span>
</div>
\`\`\`

#### 🎯 Action Item for This Week:
Audit your top 3 bestsellers and replace standard paragraph descriptions with visual spec badges and estimated shipping countdowns.

---
Would you like to generate product title formulas or review your checkout abandonment funnel next?`;
  } else if (p.includes('react') || p.includes('code') || p.includes('next') || p.includes('javascript') || p.includes('typescript')) {
    fullResponse = `Here is a clean, production-grade implementation tailored for your architecture:

\`\`\`typescript
import React, { useState, useEffect, useCallback } from 'react';

interface AsyncDataState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
}

export function useDataStream<T>(endpoint: string) {
  const [state, setState] = useState<AsyncDataState<T>>({
    data: null,
    loading: true,
    error: null,
  });

  const fetchData = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error(\`Request failed with status \${res.status}\`);
      const json = await res.json();
      setState({ data: json, loading: false, error: null });
    } catch (err) {
      setState({ data: null, loading: false, error: err as Error });
    }
  }, [endpoint]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { ...state, refetch: fetchData };
}
\`\`\`

### Key Features:
* **Strict Type-Safety:** Generic \`<T>\` guarantees typed responses across components.
* **Automatic Error Handling:** Catches both network disconnects and HTTP status errors.
* **Refetch Capability:** Exposes \`refetch\` for easy pull-to-refresh or polling workflows.`;
  } else if (p.includes('email') || p.includes('follow-up') || p.includes('draft')) {
    fullResponse = `Here is a polished, high-converting email draft:

---

**Subject:** Partnership Follow-up: Scaling FrontierX Infrastructure & Product Operations

Dear [Name / Team],

I hope you are having a productive week.

Following up on our recent conversation, I wanted to touch base regarding our store expansion and upcoming product milestones. We have finalized our integration specs and are ready to move forward with the next stage of deployment.

Could you confirm a convenient 15-minute slot this week for a quick alignment call? Alternatively, feel free to share the onboarding paperwork directly.

Looking forward to your reply.

Best regards,  
**${settings.userName || 'Ahmad Raza'}**  
Founder & CEO | FrontierX`;
  } else {
    fullResponse = `I'm here to help you work through this! 

Here is a structured breakdown:

1. **Core Objective:** Direct focus on high efficiency, clean execution, and modular architecture.
2. **Strategy & Best Practices:**
   * Break down large milestones into verifiable, independent tasks.
   * Implement automated pipelines for deployment and consistency.
   * Focus on user experience, responsive dark-mode aesthetics, and fast load times.

\`\`\`markdown
# Action Plan
- [x] Configure production environment
- [x] Integrate streaming responses & local storage database
- [ ] Connect custom API keys or cloud webhooks
\`\`\`

Let me know what specific area you'd like to dive into next, or if you'd like me to draft code, copy, or technical documentation!`;
  }

  // Stream out tokens chunk by chunk
  const chunks = fullResponse.split(' ');
  let accumulated = '';

  for (let i = 0; i < chunks.length; i++) {
    if (signal?.aborted) {
      callbacks.onError(new Error('Generation cancelled'));
      return;
    }

    const chunk = (i === 0 ? '' : ' ') + chunks[i];
    accumulated += chunk;
    callbacks.onChunk(chunk);

    // Realistic typing delay
    const delay = Math.floor(Math.random() * 20) + 15;
    await new Promise((r) => setTimeout(r, delay));
  }

  callbacks.onComplete(accumulated, thought);
}
