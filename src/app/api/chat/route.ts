import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { messages, model, settings } = await req.json();
    const openaiApiKey = process.env.OPENAI_API_KEY || settings?.apiKey;
    const geminiApiKey = process.env.GEMINI_API_KEY || settings?.geminiApiKey;

    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'A non-empty messages array is required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 1. If OpenAI API Key is provided
    if (openaiApiKey) {
      const modelName = model === 'thinking' ? 'gpt-5.6-sol' : model === 'gpt-4o' ? 'gpt-4o' : 'gpt-5.6-luna';
      // Only the deployer can configure a server-side upstream. Accepting a URL
      // from the request body would turn this route into an SSRF proxy.
      const baseUrl = (process.env.CUSTOM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');

      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiApiKey}`,
        },
        body: JSON.stringify({
          model: modelName,
          messages: [
            {
              role: 'system',
              content: `You are ChatGPT, a helpful, versatile AI assistant. User: ${settings?.userName || 'User'}. Instructions: ${settings?.customInstructions?.responseStyle || 'Structured, clear, helpful.'}`,
            },
            ...messages.map((m: any) => ({ role: m.role, content: m.content })),
          ],
          stream: true,
          ...(model === 'thinking' ? { reasoning_effort: 'high' } : { temperature: 0.7 }),
        }),
      });

      if (!response.ok) {
        return new Response(`OpenAI API error (${response.status})`, { status: response.status });
      }

      // Proxy OpenAI stream back to client
      const encoder = new TextEncoder();
      const decoder = new TextDecoder();

      const stream = new ReadableStream({
        async start(controller) {
          const reader = response.body?.getReader();
          if (!reader) {
            controller.close();
            return;
          }

          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;

              const chunk = decoder.decode(value);
              const lines = chunk.split('\n');

              for (const line of lines) {
                if (line.startsWith('data: ') && line !== 'data: [DONE]') {
                  try {
                    const parsed = JSON.parse(line.slice(6));
                    const delta = parsed.choices[0]?.delta?.content || '';
                    if (delta) {
                      controller.enqueue(encoder.encode(delta));
                    }
                  } catch {
                    // skip malformed JSON chunk
                  }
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
          'Cache-Control': 'no-cache',
        },
      });
    }

    // 2. If Gemini API Key is provided
    if (geminiApiKey) {
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:streamGenerateContent?key=${geminiApiKey}&alt=sse`;

      const contents = messages.map((m: any) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      const response = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents }),
      });

      if (!response.ok) {
        return new Response(`Gemini API error: ${response.statusText}`, { status: response.status });
      }

      const encoder = new TextEncoder();
      const decoder = new TextDecoder();

      const stream = new ReadableStream({
        async start(controller) {
          const reader = response.body?.getReader();
          if (!reader) {
            controller.close();
            return;
          }

          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;

              const chunk = decoder.decode(value);
              const lines = chunk.split('\n');

              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  try {
                    const data = JSON.parse(line.slice(6));
                    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
                    if (text) {
                      controller.enqueue(encoder.encode(text));
                    }
                  } catch {
                    // skip parse error
                  }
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
          'Cache-Control': 'no-cache',
        },
      });
    }

    // 3. Fallback: streaming demo response
    const lastMsg = messages[messages.length - 1]?.content || 'Hello';
    const fallbackText = `I have received your request regarding: "${lastMsg}".\n\nHere is a complete, structured analysis:\n\n* **Status:** Operational\n* **Deployment Platform:** Vercel\n* **Model Mode:** ${model || 'Instant'}\n\n\`\`\`javascript\n// Next.js streaming is active\nconsole.log("Ready to deploy on Vercel!");\n\`\`\`\n\nAdd an OpenAI or Gemini API key for live model responses.`;

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const words = fallbackText.split(' ');
        for (let i = 0; i < words.length; i++) {
          const piece = (i === 0 ? '' : ' ') + words[i];
          controller.enqueue(encoder.encode(piece));
          await new Promise((r) => setTimeout(r, 20));
        }
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
      },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Unable to process the chat request.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
