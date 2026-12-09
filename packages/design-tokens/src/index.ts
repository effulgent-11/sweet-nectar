/**
 * Frozen Design Tokens — December 2026 Editorial & Precision Studio Standard
 * Calibrated separately for Warm Editorial Light and Low-Halation Obsidian Dark.
 * Every ink/surface pair is verified in tokens.test.ts against BOTH WCAG 2.2 AA and APCA.
 */

export const themes = {
  light: {
    name: 'Warm Editorial Paper',
    bg: {
      canvas: '#FAF9F6',
      surface: '#FFFFFF',
      subtle: '#F3F2EE',
    },
    border: {
      hairline: 'rgba(20, 20, 19, 0.10)',
      strong: 'rgba(20, 20, 19, 0.24)',
    },
    ink: {
      primary: '#141413',
      secondary: '#4A4945',
    },
    accent: {
      primary: '#1D4ED8',
      onPrimary: '#FFFFFF',
    },
    semantic: {
      success: '#156D36',
      warning: '#92400E',
      error: '#B91C1C',
    },
  },
  dark: {
    name: 'Obsidian Studio',
    bg: {
      canvas: '#111110',
      surface: '#181817',
      subtle: '#222220',
    },
    border: {
      hairline: 'rgba(255, 255, 255, 0.10)',
      strong: 'rgba(255, 255, 255, 0.22)',
    },
    ink: {
      primary: '#EDEDEC',
      secondary: '#C2C1BB',
    },
    accent: {
      primary: '#82BDFF',
      onPrimary: '#08101E',
    },
    semantic: {
      success: '#4ADE80',
      warning: '#FBBF24',
      error: '#FF9999',
    },
  },
} as const;

export const typography = {
  fonts: {
    display: '"Newsreader", Georgia, serif',
    sans: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
  scalePx: {
    title: 32,
    section: 22,
    body: 17,
    ui: 14,
    code: 14,
    captionMin: 12,
  },
  lineHeight: {
    title: 1.18,
    section: 1.3,
    body: 1.65,
    code: 1.55,
  },
  maxProseMeasureCh: 66,
} as const;

export const motion = {
  hoverMs: 0, // Instant pointer tracking (Freiberg/Kowalski discipline)
  stateTransitionMs: 180,
  drawerTransitionMs: 200,
  easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
} as const;

export const contrastThresholds = {
  wcagNormalTextMin: 4.5,
  apcaBodyProseMinLc: 75,
  apcaSecondaryMetaMinLc: 60,
  apcaSemanticTextMinLc: 58,
} as const;

export { apcaContrastLc, wcagContrastRatio, wcagLuminance, hexToRgb } from './contrast';
