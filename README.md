# CoThink

CoThink is a polished multi-model AI web app built with Next.js, React, Tailwind CSS, and TypeScript.

Provider credentials stay server-side. The browser never asks for, stores, displays, or sends API keys.

## What Works

- CoThink branding across the app shell, metadata, composer, and settings.
- Server-side model routing for OpenRouter and direct Gemini models.
- Live `/api/models` discovery with provider grouping and searchable model selector.
- 50+ OpenRouter-routable fallback models when OpenRouter is configured but live discovery fails.
- Text streaming through `/api/chat`.
- Image generation route through OpenRouter image-capable models.
- Modern file uploads with server-side extraction for PDF, DOCX, TXT, Markdown, CSV, XLSX, JSON, source code, and common images.
- File-aware chat context with chunking and simple relevance selection to avoid dumping huge documents into every prompt.
- Vision-capable image attachments for models that support image input.
- Optional Supabase storage for uploaded originals.
- Persistent Memory & Project Context saved server-side in Supabase Storage.
- Local browser conversation history with search, pin, rename, delete, export, and clear controls.
- Subtle UI animations that respect `prefers-reduced-motion`.

## Environment Variables

Required for multi-model chat and image generation:

```bash
OPENROUTER_API_KEY=your_openrouter_api_key_here
```

Optional direct Gemini support:

```bash
GEMINI_API_KEY=your_gemini_api_key_here
```

Optional Supabase upload storage:

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
SUPABASE_STORAGE_BUCKET=cothink-uploads
COTHINK_MEMORY_BUCKET=cothink-uploads
COTHINK_MEMORY_PATH=state/default-workspace/memory.json
```

Optional OpenRouter metadata:

```bash
APP_PUBLIC_URL=https://your-domain.com
```

## Local Development

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Vercel Deployment

1. Import the GitHub repository into Vercel.
2. Add `OPENROUTER_API_KEY` in Project Settings > Environment Variables.
3. Add `GEMINI_API_KEY` if you want direct Gemini models.
4. Add the Supabase variables if you want uploaded originals stored in Supabase.
5. Redeploy after saving environment variables.

## Architecture

```text
UI
  -> ModelSelector
  -> ChatInput / file upload / image mode
  -> API routes

Backend
  -> /api/models  -> OpenRouter + Gemini discovery
  -> /api/chat    -> provider router -> streamed normalized text
  -> /api/images  -> OpenRouter image generation
  -> /api/files   -> validation -> extraction -> chunking -> optional Supabase storage
  -> /api/memory  -> Supabase Storage JSON -> chat system context
```

## Persistent Memory

CoThink includes a Memory tab in Settings. Users can save project context and individual active memories, then the server adds them to future `/api/chat` requests automatically. This uses Supabase Storage through server-only environment variables; if Supabase is not configured, the UI shows a setup-needed state and does not pretend memory is available.

## Supported Uploads

- PDF: text extraction with page count where available.
- DOCX: raw document text extraction.
- CSV/XLSX/XLS: sheet-aware tabular extraction.
- TXT/Markdown/JSON/source code: text-preserving extraction.
- PNG/JPG/JPEG/WebP: preview plus vision-model input.

Uploaded files are validated by size and type. Source code is never executed.

## Scripts

```bash
npm run dev
npm run typecheck
npm run build
npm run start
```
