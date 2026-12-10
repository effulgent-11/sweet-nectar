import type { Metadata } from 'next';
import { LearnerProvider } from '@/lib/learner-store';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'Forma — Interactive Learning & Study Studio',
  description:
    'A serene, deeply interactive space for learning and studying—combining lucid book-grade writing, touchable visual instruments, real practice labs, spaced recall, and personal guidance from Nandini.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="alabaster" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <LearnerProvider>{children}</LearnerProvider>
      </body>
    </html>
  );
}
