/**
 * Multi-Theme Visual Identity System — ADR-002 Visibly Chromatic Deep Ink + Nature Reading System
 * Light-first (Warm Ivory default + 3 organic daylight themes + 1 calm evening theme).
 * Uses unmistakably chromatic deep inks (Botanical Forest, Prussian Indigo-Slate, Maritime Navy,
 * Deep Pine, Deep Mulberry, Warm Cream-Mint) instead of flat-black monotony.
 * Every ink/surface pair is mathematically verified in tokens.test.ts against BOTH WCAG 2.2 AA and APCA.
 */

export const themes = {
  atelier: {
    name: 'Warm Ivory',
    mode: 'light' as const,
    bg: {
      canvas: '#F6F2E9',
      surface: '#FFFDF9',
      subtle: '#F1EADE',
    },
    glass: {
      panel: 'rgba(255, 253, 249, 0.90)',
      elevated: 'rgba(255, 253, 249, 0.95)',
      specularBorder: 'rgba(255, 255, 255, 0.96)',
      hairline: 'rgba(17, 64, 52, 0.12)',
      strong: 'rgba(17, 64, 52, 0.22)',
    },
    ink: {
      heading: '#114034',   // Deep Botanical Forest (WCAG 11.44:1 · APCA Lc 95.4)
      primary: '#1C324A',   // Prussian Indigo-Slate (WCAG 12.88:1 · APCA Lc 98.2)
      secondary: '#5D4B3B', // Warm Bronze-Umber metadata (WCAG 8.15:1 · APCA Lc 87.5)
    },
    accent: {
      primary: '#134A3C',   // Deep Forest Emerald (WCAG 9.97:1 · APCA Lc 96.1)
      spark: '#A63C0E',     // Burnished Terracotta
      onPrimary: '#FFFDF9',
    },
    semantic: {
      success: '#0F5E45',   // Botanical Emerald
      warning: '#8C4B04',   // Warm Honey-Ochre
      error: '#9F1D1D',     // Archival Crimson
    },
  },
  alabaster: {
    name: 'Morning Sky',
    mode: 'light' as const,
    bg: {
      canvas: '#ECF3FA',
      surface: '#FFFFFF',
      subtle: '#EAF2FA',
    },
    glass: {
      panel: 'rgba(255, 255, 255, 0.90)',
      elevated: 'rgba(255, 255, 255, 0.95)',
      specularBorder: 'rgba(255, 255, 255, 0.96)',
      hairline: 'rgba(16, 50, 92, 0.12)',
      strong: 'rgba(16, 50, 92, 0.22)',
    },
    ink: {
      heading: '#10325C',   // Deep Maritime Navy (WCAG 12.86:1 · APCA Lc 98.7)
      primary: '#1C3958',   // Archival Navy-Slate (WCAG 11.83:1 · APCA Lc 97.0)
      secondary: '#46607A', // Horizon Slate metadata
    },
    accent: {
      primary: '#124472',   // Deep Ocean Cobalt
      spark: '#B5360E',     // Warm Terracotta
      onPrimary: '#FFFFFF',
    },
    semantic: {
      success: '#0A5E56',   // Mineral Jade
      warning: '#944D08',   // Burnished Amber
      error: '#A81D1D',     // Quiet Carmine
    },
  },
  botanical: {
    name: 'Sage Mist',
    mode: 'light' as const,
    bg: {
      canvas: '#E9F3EE',
      surface: '#FFFFFF',
      subtle: '#EBF4EF',
    },
    glass: {
      panel: 'rgba(255, 255, 255, 0.90)',
      elevated: 'rgba(255, 255, 255, 0.95)',
      specularBorder: 'rgba(255, 255, 255, 0.96)',
      hairline: 'rgba(14, 66, 49, 0.12)',
      strong: 'rgba(14, 66, 49, 0.22)',
    },
    ink: {
      heading: '#0E4231',   // Deep Pine (WCAG 11.40:1 · APCA Lc 96.0)
      primary: '#1A4236',   // Forest Slate (WCAG 11.19:1 · APCA Lc 95.7)
      secondary: '#3F6356', // Calm Eucalyptus metadata
    },
    accent: {
      primary: '#0F4F38',   // Deep Viridian
      spark: '#A93D0D',     // Warm Clay
      onPrimary: '#FFFFFF',
    },
    semantic: {
      success: '#0E5E40',   // Botanical Emerald
      warning: '#8A4808',   // Warm Ochre
      error: '#A8221A',     // Clean Vermilion
    },
  },
  dawn: {
    name: 'Soft Rose',
    mode: 'light' as const,
    bg: {
      canvas: '#F4EBF0',
      surface: '#FFFFFF',
      subtle: '#F4EAF0',
    },
    glass: {
      panel: 'rgba(255, 255, 255, 0.90)',
      elevated: 'rgba(255, 255, 255, 0.95)',
      specularBorder: 'rgba(255, 255, 255, 0.96)',
      hairline: 'rgba(74, 21, 56, 0.12)',
      strong: 'rgba(74, 21, 56, 0.22)',
    },
    ink: {
      heading: '#4A1538',   // Deep Mulberry (WCAG 14.43:1 · APCA Lc 100.7)
      primary: '#352142',   // Plum Slate (WCAG 14.51:1 · APCA Lc 101.2)
      secondary: '#664970', // Soft Plum-Stone metadata
    },
    accent: {
      primary: '#6E1D46',   // Rich Berry
      spark: '#A31B45',     // Rosewood
      onPrimary: '#FFFFFF',
    },
    semantic: {
      success: '#0B5D51',   // Jade Teal
      warning: '#944708',   // Warm Amber
      error: '#A81F1F',     // Clean Crimson
    },
  },
  midnight: {
    name: 'Night',
    mode: 'dark' as const,
    bg: {
      canvas: '#0B111A',
      surface: '#0F1622',
      subtle: '#182436',
    },
    glass: {
      panel: 'rgba(11, 17, 26, 0.92)',
      elevated: 'rgba(19, 28, 43, 0.94)',
      specularBorder: 'rgba(255, 255, 255, 0.13)',
      hairline: 'rgba(216, 232, 246, 0.12)',
      strong: 'rgba(216, 232, 246, 0.22)',
    },
    ink: {
      heading: '#EBF7F2',   // Warm Cream-Mint (WCAG 16.51:1 · APCA Lc 99.8)
      primary: '#D8E6F5',   // Soft Mist-Blue (WCAG 14.30:1 · APCA Lc 89.6)
      secondary: '#B0C4D8', // Calm Silver-Mist metadata (APCA Lc >= 68)
    },
    accent: {
      primary: '#58CFA6',   // Luminous Mint-Teal
      spark: '#FFB085',     // Warm Apricot-Gold
      onPrimary: '#0A1814',
    },
    semantic: {
      success: '#64E8BC',   // Mineral Mint
      warning: '#F5C77A',   // Warm Amber
      error: '#FFA8A8',     // Soft Coral (composited APCA Lc >= 66)
    },
  },
} as const;

export type ThemeId = keyof typeof themes;

export const typography = {
  fonts: {
    display: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Plus Jakarta Sans", system-ui, sans-serif',
    sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Plus Jakarta Sans", system-ui, sans-serif',
    mono: '"JetBrains Mono", "SF Mono", ui-monospace, SFMono-Regular, monospace',
  },
  scalePx: {
    title: 34,
    section: 22,
    body: 16.5,
    ui: 13.5,
    code: 13.5,
    captionMin: 12,
  },
  lineHeight: {
    title: 1.14,
    section: 1.24,
    body: 1.74,
    code: 1.58,
  },
  maxProseMeasureCh: 65,
} as const;

export const motion = {
  hoverMs: 0,
  stateTransitionMs: 180,
  drawerTransitionMs: 220,
  easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
} as const;

export const contrastThresholds = {
  wcagNormalTextMin: 4.5,
  apcaBodyProseMinLc: 75,
  apcaSecondaryMetaMinLc: 60,
  apcaSemanticTextMinLc: 58,
} as const;

export { apcaContrastLc, wcagContrastRatio, wcagLuminance, hexToRgb } from './contrast';
