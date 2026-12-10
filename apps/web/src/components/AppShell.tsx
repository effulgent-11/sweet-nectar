'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { themes, type ThemeId } from '@nectar/design-tokens';
import { TUTOR_IDENTITY } from '@nectar/ai-engine';
import { useLearner } from '@/lib/learner-store';

export const BRAND_NAME = 'Sweet Nectar';

const THEME_SWATCHES: { id: ThemeId; swatch: string; label: string }[] = [
  { id: 'atelier', swatch: '#ECE2CE', label: themes.atelier.name },
  { id: 'alabaster', swatch: '#D6E4EE', label: themes.alabaster.name },
  { id: 'botanical', swatch: '#D2E5DC', label: themes.botanical.name },
  { id: 'dawn', swatch: '#ECDBE3', label: themes.dawn.name },
  { id: 'midnight', swatch: '#172434', label: themes.midnight.name },
];

export interface AppShellProps {
  breadcrumbCourse?: string;
  breadcrumbLesson?: string;
  showSidebarToggle?: boolean;
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  nandiniOpen?: boolean;
  onOpenNandini?: () => void;
  showNandiniButton?: boolean;
  workspaceMode?: boolean;
  children: React.ReactNode;
}

export function AppShell({
  breadcrumbCourse,
  breadcrumbLesson,
  showSidebarToggle = false,
  sidebarOpen = true,
  onToggleSidebar,
  nandiniOpen = false,
  onOpenNandini,
  showNandiniButton = true,
  workspaceMode = false,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const { state, setTheme } = useLearner();

  const emblemSrc =
    state.theme === 'midnight' ? '/brand/hummingbird-dark.webp' : '/brand/hummingbird-light.webp';

  const isCurriculum = pathname === '/map' || pathname === '/curriculum';

  return (
    <div className={workspaceMode ? 'sn-app-frame is-workspace' : 'sn-app-frame'}>
      <header className="sn-topbar">
        <div className="sn-topbar-left">
          {showSidebarToggle && onToggleSidebar && (
            <button
              type="button"
              id="toggle-sidebar-btn"
              className={`sn-icon-btn ${sidebarOpen ? 'is-active' : ''}`}
              onClick={onToggleSidebar}
              aria-label={sidebarOpen ? 'Collapse curriculum sidebar' : 'Expand curriculum sidebar'}
              aria-expanded={sidebarOpen}
              title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
            >
              <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path
                  d="M2.5 4.5H15.5M2.5 9H15.5M2.5 13.5H15.5"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}

          <Link href="/" className="sn-brand" aria-label={`${BRAND_NAME} Home`}>
            <img
              src={emblemSrc}
              alt=""
              width={24}
              height={24}
              className="sn-brand-emblem"
              decoding="async"
            />
            <span className="sn-brand-wordmark">{BRAND_NAME}</span>
          </Link>

          {breadcrumbCourse && (
            <div className="sn-breadcrumb" aria-label="Current location">
              <span className="sn-breadcrumb-sep" aria-hidden="true">
                /
              </span>
              <Link href="/curriculum" className="sn-breadcrumb-course">
                {breadcrumbCourse}
              </Link>
              {breadcrumbLesson && (
                <>
                  <span className="sn-breadcrumb-sep" aria-hidden="true">
                    /
                  </span>
                  <span className="sn-breadcrumb-lesson">{breadcrumbLesson}</span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="sn-topbar-right">
          <nav className="sn-top-links" aria-label="Primary navigation">
            <Link
              href="/"
              className={`sn-top-link sn-top-link-home ${pathname === '/' ? 'is-active' : ''}`}
            >
              Home
            </Link>
            <Link href="/curriculum" className={`sn-top-link ${isCurriculum ? 'is-active' : ''}`}>
              Curriculum
            </Link>
          </nav>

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
              className={`sn-nandini-toggle ${nandiniOpen ? 'is-active' : ''}`}
              onClick={onOpenNandini}
              aria-pressed={nandiniOpen}
            >
              {TUTOR_IDENTITY.name}
            </button>
          )}
        </div>
      </header>

      <main className={workspaceMode ? 'sn-workspace-root' : undefined}>{children}</main>
    </div>
  );
}
