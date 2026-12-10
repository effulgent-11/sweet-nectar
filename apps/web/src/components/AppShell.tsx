'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { themes, type ThemeId } from '@nectar/design-tokens';
import { TUTOR_IDENTITY } from '@nectar/ai-engine';
import { useLearner } from '@/lib/learner-store';

export const BRAND_NAME = 'Forma';

const THEME_SWATCHES: { id: ThemeId; swatch: string; label: string }[] = [
  { id: 'alabaster', swatch: '#D6E4EE', label: themes.alabaster.name },
  { id: 'botanical', swatch: '#D2E5DC', label: themes.botanical.name },
  { id: 'atelier', swatch: '#ECE2CE', label: themes.atelier.name },
  { id: 'dawn', swatch: '#ECDBE3', label: themes.dawn.name },
  { id: 'midnight', swatch: '#172434', label: themes.midnight.name },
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
          <Link href="/" className="sn-brand" aria-label={`${BRAND_NAME} Home`}>
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path
                d="M16 4.5L27.5 16L16 27.5L4.5 16L16 4.5Z"
                stroke="var(--ink-heading)"
                strokeWidth="1.65"
              />
              <path
                d="M16 9.2C19.8 9.2 22.8 12.2 22.8 16C22.8 19.8 19.8 22.8 16 22.8"
                stroke="var(--accent-primary)"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <circle cx="16" cy="16" r="2.7" fill="var(--accent-spark)" />
            </svg>
            <span>{BRAND_NAME}</span>
          </Link>

          <nav className="sn-nav" aria-label="Primary navigation">
            <Link href="/" className={`sn-nav-link ${pathname === '/' ? 'is-active' : ''}`}>
              Library
            </Link>
            <Link
              href={learnHref}
              className={`sn-nav-link ${pathname.startsWith('/learn') ? 'is-active' : ''}`}
            >
              Study
            </Link>
            <Link href="/map" className={`sn-nav-link ${pathname === '/map' ? 'is-active' : ''}`}>
              Map
            </Link>
          </nav>

          <div className="sn-header-actions">
            <div className="sn-theme-dots" role="group" aria-label="Theme palette">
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
