import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ChatGPT',
  description: 'A full-featured ChatGPT clone with streaming responses, markdown rendering, voice dictation, and dark mode UI ready for Vercel.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>✨</text></svg>" />
      </head>
      <body className="bg-[#0d0d0d] text-[#ececec] antialiased overflow-hidden selection:bg-emerald-800 selection:text-white">
        {children}
      </body>
    </html>
  );
}
