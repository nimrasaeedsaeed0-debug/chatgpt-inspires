# ChatGPT Web Application Clone

A production-ready, full-featured **ChatGPT-inspired** web application built with **Next.js 16**, **React 19**, **Tailwind CSS**, and **TypeScript**, ready for deployment on **Vercel**.

---

## 📸 Interface & Features Overview

Designed to match the ChatGPT UI:

* **Dark Theme (OLED / Pitch Black):** `#000000` / `#0d0d0d` background, `#171717` sidebar, `#212121` input box, and subtle `#2f2f2f` borders.
* **Collapsible Left Sidebar:**
  * **New chat** button with keyboard shortcut (`⌘K` / `Ctrl+K`).
  * Navigation shortcuts: **Library**, **Projects** (with add/delete project manager), **Scheduled**, **Plugins**, and **More**.
  * **Pinned Chats:** Quick access to pinned threads (e.g. *Optimize product conversions*).
  * **Recents List:** Chronological chat history with inline rename, pin/unpin, and delete actions.
  * **User Profile Footer:** User avatar (`AR`), **Ahmad raza**, and **Plus** status badge with quick settings access.
* **Top Navigation Bar:**
  * Collapsible sidebar toggle button.
  * **Chat / Work** pill switch.
  * Search dialog trigger (`⌘F` / `Ctrl+F`), Share conversation link, and Reset actions.
* **Main Chat View & Empty State:**
  * Hero headline: *"What’s on your mind today?"*
  * High-converting suggestion chip: *"Give me one short lesson each week on running my tech-product store"* (with multi-color sparkle badge), plus e-commerce, coding, and email templates.
* **Interactive Bottom Prompt Box:**
  * **Attach / Tools (+) Menu:** File upload (PDF, code, markdown), Web Search, Deep Thinking, and Canvas mode.
  * **Auto-expanding Textarea:** Seamless typing with "Ask ChatGPT" placeholder.
  * **Model Selector Dropdown:** Instant, Thinking (o1/o3-mini style multi-step reasoning), GPT-4o, GPT-4o mini, and Web Browsing.
  * **Voice Dictation (Mic):** Real-time Speech-to-Text via Web Speech API.
  * **Interactive Voice Mode Button:** Orange waveform button opening a full-screen voice mode modal with an animated pulsating audio orb.
  * **Send / Stop Streaming Button:** Smooth dynamic states.
* **Rich Message Rendering:**
  * Markdown typography (Headings, bullet/numbered lists, blockquotes, tables, inline code).
  * Syntax-highlighted code blocks with programming language badge and **1-click "Copy code"** button with feedback.
  * Real-time streaming typing effect.
  * Message action bar: Copy message, Text-to-Speech (read aloud), Thumbs up / Thumbs down feedback, and Regenerate response.
* **Storage & Customization:**
  * Instant offline client persistence in `localStorage`.
  * Multi-provider API support: Built-in intelligent simulator, OpenAI API key, Google Gemini API key, or Custom endpoint (e.g., Ollama / OpenRouter).
  * Custom Instructions configuration (User background & preferred response format).
  * Data export to JSON.

---

## 🚀 Step-by-Step: Push to a New GitHub Repository

Follow these simple steps to push this project to your GitHub account:

### 1. Create a New Repository on GitHub
1. Go to [https://github.com/new](https://github.com/new).
2. Repository name: `chatgpt-inspires`.
3. Set visibility to **Public** or **Private**.
4. **Do NOT** check "Initialize with README" (we already have a complete repo ready).
5. Click **Create repository**.

### 2. Push Code from Your Terminal / Workspace
Run the following commands in the project directory:

```bash
# Navigate to the project folder
cd chatgpt-inspires

# Ensure all files are staged and committed
git add .
git commit -m "Initial commit: Complete ChatGPT clone web app ready for Vercel"

# Rename branch to main
git branch -M main

# Add your GitHub repository as remote origin (replace with your repo URL)
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/chatgpt-inspires.git

# Push the code to GitHub
git push -u origin main
```

---

## ⚡ Step-by-Step: Deploy to Vercel

### Method 1: Deploy via Vercel Dashboard (Recommended)

1. Log in to [https://vercel.com/](https://vercel.com/).
2. Click **Add New...** → **Project**.
3. Select your newly created `chatgpt-inspires` GitHub repository and click **Import**.
4. In the **Configure Project** screen:
   * **Framework Preset:** `Next.js` (automatically detected).
   * **Root Directory:** `./`
   * **Environment Variables (Optional):**
     * `OPENAI_API_KEY`: `your_openai_api_key`
     * `GEMINI_API_KEY`: `your_gemini_api_key`
5. Click **Deploy**. Your app will be live globally in ~1 minute with an automatic `*.vercel.app` URL!

### Method 2: Deploy via Vercel CLI

```bash
# Install Vercel CLI (if not already installed)
npm i -g vercel

# Deploy immediately
vercel
```

---

## 💻 Local Development Setup

To run the application locally on your computer:

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_GITHUB_USERNAME/chatgpt-inspires.git
cd chatgpt-inspires

# 2. Install dependencies
npm ci

# 3. Create .env.local (optional, for real API keys)
cp .env.example .env.local

# 4. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> **Zero-Dependency Instant Preview:** You can also directly open `public/index.html` in any web browser without running Node/npm.

---

## 📁 Project Structure

```text
chatgpt-inspires/
├── .env.example              # Template for API keys
├── .gitignore                # Git ignore rules
├── next.config.mjs           # Next.js configuration
├── package.json              # Project scripts and dependencies
├── postcss.config.js         # PostCSS configuration
├── README.md                 # Complete documentation & deploy guide
├── tailwind.config.js        # Tailwind CSS dark theme palette
├── tsconfig.json             # TypeScript configuration
├── vercel.json               # Vercel deployment settings
├── public/
│   └── index.html            # Standalone zero-dependency browser preview
└── src/
    ├── app/
    │   ├── api/
    │   │   └── chat/
    │   │       └── route.ts  # Streaming AI API route
    │   ├── globals.css       # Global dark styles & typography
    │   ├── layout.tsx        # HTML head & root layout
    │   └── page.tsx          # Main ChatGPT interface & state management
    ├── components/
    │   ├── ChatInput.tsx      # Prompt box, tool menu, mic, voice mode button
    │   ├── EmptyState.tsx     # Hero greeting & suggestion chips
    │   ├── Header.tsx         # Top bar with Chat/Work pill toggle & search
    │   ├── MessageItem.tsx    # Bubble, markdown, syntax highlighted code, actions
    │   ├── MessageList.tsx    # Message feed container with auto-scroll
    │   ├── ProjectModal.tsx   # Workspace project creator modal
    │   ├── SearchModal.tsx    # Search dialog across all conversations
    │   ├── SettingsModal.tsx  # API Keys, profile, custom instructions & data export
    │   ├── Sidebar.tsx        # Collapsible sidebar, pinned/recents & user profile
    │   └── VoiceModeModal.tsx # Interactive voice mode with animated pulsing orb
    └── lib/
        ├── ai-engine.ts       # Streaming AI client (OpenAI, Gemini & simulator)
        ├── storage.ts         # LocalStorage persistence & starter data
        └── types.ts           # TypeScript interfaces & types
```

---

## 🛡️ License

MIT License. Open source and customizable for personal or commercial use.
