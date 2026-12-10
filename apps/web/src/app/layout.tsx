import type { Metadata } from 'next';
import { LearnerProvider } from '@/lib/learner-store';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'Sweet Nectar — Interactive Learning',
  description:
    'A calm, deeply interactive space for understanding complex subjects—pairing publishable-grade writing with live visual instruments, deterministic Python labs, spaced recall, and Nandini.',
  icons: {
    icon: '/brand/hummingbird-light.webp',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="atelier" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <LearnerProvider>{children}</LearnerProvider>
      </body>
    </html>
  );
}
