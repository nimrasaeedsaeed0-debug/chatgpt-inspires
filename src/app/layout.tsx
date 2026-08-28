import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CoThink',
  description: 'A polished multi-model AI workspace with server-side model routing, uploads, and image generation.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><circle cx=%2250%22 cy=%2250%22 r=%2242%22 fill=%22%2310a37f%22/></svg>" />
      </head>
      <body className="overflow-hidden bg-[#212121] text-[#ececec] antialiased selection:bg-[#10a37f] selection:text-white">
        {children}
      </body>
    </html>
  );
}
