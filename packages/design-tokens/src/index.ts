/**
 * Frozen Visual Identity Tokens — Atelier Ivory (Light) & Midnight Velvet Slate (Dark)
 * Inspired by Stripe Press editorial warmth, Swiss horology precision, and Leica matte surfaces.
 * Every ink/surface pair is mathematically verified in tokens.test.ts against BOTH WCAG 2.2 AA and APCA.
 */

export const themes = {
  light: {
    name: 'Atelier Ivory',
    bg: {
      canvas: '#F7F3EB',
      surface: '#FFFDF9',
      subtle: '#EFE9DD',
    },
    border: {
      hairline: 'rgba(25, 23, 21, 0.11)',
      strong: 'rgba(25, 23, 21, 0.24)',
    },
    ink: {
      primary: '#191715',
      secondary: '#4E4840',
    },
    accent: {
      primary: '#1B45B8', // Deep Ultramarine Ink
      spark: '#A64212',   // Burnished Terracotta (curiosity & focal arcs)
      onPrimary: '#FFFDF9',
    },
    semantic: {
      success: '#166547', // Botanical Forest Sage
      warning: '#8F4A0C', // Warm Ochre
      error: '#B42318',   // Crimson Ink
    },
  },
  dark: {
    name: 'Midnight Velvet Slate',
    bg: {
      canvas: '#0F1216',
      surface: '#161B22',
      subtle: '#1E2530',
    },
    border: {
      hairline: 'rgba(242, 239, 233, 0.10)',
      strong: 'rgba(242, 239, 233, 0.22)',
    },
    ink: {
      primary: '#F2EFE9',   // Warm Parchment Off-White (zero halation)
      secondary: '#C5C0B6', // Warm Silver-Sand
    },
    accent: {
      primary: '#82BDFF', // Glacial Cerulean
      spark: '#E8B86D',   // Brushed Champagne Gold (focal arcs & instruments)
      onPrimary: '#08101E',
    },
    semantic: {
      success: '#5CE0A8', // Jade Emerald
      warning: '#F5C451', // Warm Amber
      error: '#FF9999',   // Soft Coral
    },
  },
} as const;

export const typography = {
  fonts: {
    display: '"Newsreader", "Instrument Serif", Georgia, serif',
    sans: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
  scalePx: {
    title: 34,
    section: 22,
    body: 17,
    ui: 14,
    code: 14,
    captionMin: 12,
  },
  lineHeight: {
    title: 1.15,
    section: 1.28,
    body: 1.65,
    code: 1.55,
  },
  maxProseMeasureCh: 66,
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
