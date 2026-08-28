# ChatGPT Inspires

A clean ChatGPT-style web app built with Next.js, React, Tailwind CSS, and TypeScript.

The app uses a server-side OpenAI API route for real streaming responses. API keys are never entered in the browser UI and should be configured as environment variables in Vercel or your local `.env.local` file.

## Features

- ChatGPT-inspired dark interface with responsive sidebar and composer.
- Real streaming chat responses through `src/app/api/chat/route.ts`.
- Server-only `OPENAI_API_KEY` configuration.
- Local browser conversation history with rename, pin, delete, search, export, and clear actions.
- Text/code/markdown/JSON/CSV/HTML attachment support.
- Voice dictation through the browser Speech Recognition API when available.
- Basic Markdown rendering with code blocks and copy buttons.
- Custom instructions and default model settings.

## Removed Unsupported Items

This version intentionally removes screenshot-copy features that did not have backend support:

- Seeded fake conversations and placeholder projects.
- Browser API key inputs.
- Client-side AI simulator responses.
- Plugins, scheduling, library shortcuts, Work mode, web browsing mode, Canvas mode, and fake voice chat.
- Standalone static HTML previews that did not share the real app logic.

## Environment Variables

Required:

```bash
OPENAI_API_KEY=your_openai_api_key_here
```

Optional:

```bash
OPENAI_MODEL=gpt-4o-mini
OPENAI_MODEL_INSTANT=gpt-4o-mini
OPENAI_MODEL_THINKING=gpt-4o
OPENAI_MODEL_GPT4O=gpt-4o
OPENAI_MODEL_GPT4O_MINI=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1
```

## Local Development

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Vercel Deployment

1. Import this repository into Vercel.
2. Add `OPENAI_API_KEY` in Project Settings > Environment Variables.
3. Redeploy after saving the environment variable.

The app will show a clear server configuration error if `OPENAI_API_KEY` is missing.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run typecheck
```

## Project Structure

```text
src/
  app/
    api/chat/route.ts  # Server-side OpenAI streaming route
    globals.css        # Global dark theme styles
    layout.tsx         # App metadata and root layout
    page.tsx           # Main chat shell and state management
  components/
    ChatInput.tsx      # Composer, text attachments, model selector, dictation
    EmptyState.tsx     # Clean starter prompts
    Header.tsx         # Top bar
    MessageItem.tsx    # Message rendering and actions
    MessageList.tsx    # Scrollable message feed
    SearchModal.tsx    # Local conversation search
    SettingsModal.tsx  # Profile, instructions, data controls
    Sidebar.tsx        # Local conversation history
  lib/
    ai-engine.ts       # Frontend streaming client
    storage.ts         # LocalStorage persistence
    types.ts           # Shared TypeScript types
```
