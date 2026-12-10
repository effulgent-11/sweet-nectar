'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { themes, type ThemeId } from '@nectar/design-tokens';
import { TUTOR_IDENTITY } from '@nectar/ai-engine';
import { useLearner } from '@/lib/learner-store';

const THEME_SWATCHES: { id: ThemeId; swatch: string; label: string }[] = [
  { id: 'alabaster', swatch: '#DCE8FA', label: themes.alabaster.name },
  { id: 'botanical', swatch: '#D5EAE2', label: themes.botanical.name },
  { id: 'atelier', swatch: '#F0E4CE', label: themes.atelier.name },
  { id: 'dawn', swatch: '#F0DCE4', label: themes.dawn.name },
  { id: 'midnight', swatch: '#1C2738', label: themes.midnight.name },
];

export interface AppShellProps {
  onOpenNandini?: () => void;
  showNandiniButton?: boolean;
  children: React.ReactNode;
}

export function AppShell({ onOpenNandini, showNandiniButton = true, children }: AppShellProps) {
  const pathname = usePathname();
  const { state, setTheme } = useLearner();

  const learnHref = `/learn/${state.lastVisited.courseId}/${state.lastVisited.lessonId}`;

  return (
    <>
      <header className="sn-header">
        <div className="sn-header-inner">
          <Link href="/" className="sn-brand" aria-label="Sweet Nectar Home">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 2.5C8.5 6.8 5.5 10.6 5.5 14.2C5.5 18 8.4 21 12 21C15.6 21 18.5 18 18.5 14.2C18.5 10.6 15.5 6.8 12 2.5Z"
                fill="var(--accent-soft)"
                stroke="var(--accent-primary)"
                strokeWidth="1.75"
              />
              <path
                d="M12 7.5V16.8M12 12.2L15.2 10.2"
                stroke="var(--accent-spark)"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
            <span>Sweet Nectar</span>
          </Link>

          <nav className="sn-nav" aria-label="Primary navigation">
            <Link href="/" className={`sn-nav-link ${pathname === '/' ? 'is-active' : ''}`}>
              Library
            </Link>
            <Link
              href={learnHref}
              className={`sn-nav-link ${pathname.startsWith('/learn') ? 'is-active' : ''}`}
            >
              Learn
            </Link>
            <Link href="/map" className={`sn-nav-link ${pathname === '/map' ? 'is-active' : ''}`}>
              Constellation
            </Link>
          </nav>

          <div className="sn-header-actions">
            <div className="sn-theme-dots" role="group" aria-label="Nature theme palette">
              {THEME_SWATCHES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  id={`theme-swatch-${t.id}`}
                  className={`sn-theme-dot ${state.theme === t.id ? 'is-active' : ''}`}
                  style={{ background: t.swatch }}
                  title={t.label}
                  aria-label={`Switch theme to ${t.label}`}
                  aria-pressed={state.theme === t.id}
                  onClick={() => setTheme(t.id)}
                />
              ))}
            </div>

            {showNandiniButton && onOpenNandini && (
              <button
                type="button"
                id="open-nandini-btn"
                className="sn-btn-secondary"
                onClick={onOpenNandini}
              >
                {TUTOR_IDENTITY.name}
              </button>
            )}
          </div>
        </div>
      </header>
      <main>{children}</main>
    </>
  );
}
