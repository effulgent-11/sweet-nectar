/**
 * Multi-Theme Visual Identity System — ADR-001 Refined Editorial + Nature Frosted Glass Standard
 * Light-first (4 luminous organic daylight themes + 1 calm evening theme).
 * Uses refined organic chromatic inks & bespoke petrol/viridian/indigo/iris accents
 * instead of harsh black monotony or default generic cobalt blue.
 * Every ink/surface pair is mathematically verified in tokens.test.ts against BOTH WCAG 2.2 AA and APCA.
 */

export const themes = {
  alabaster: {
    name: 'Morning Sky',
    mode: 'light' as const,
    bg: {
      canvas: '#F4F7FA',
      surface: '#FFFFFF',
      subtle: '#EBF1F6',
    },
    glass: {
      panel: 'rgba(255, 255, 255, 0.74)',
      elevated: 'rgba(255, 255, 255, 0.86)',
      specularBorder: 'rgba(255, 255, 255, 0.95)',
      hairline: 'rgba(14, 42, 71, 0.09)',
      strong: 'rgba(14, 42, 71, 0.20)',
    },
    ink: {
      heading: '#0E2A47',   // Deep Aegean Ink
      primary: '#1E3A54',   // Coastal Slate prose ink
      secondary: '#45617B', // Airy horizon metadata
    },
    accent: {
      primary: '#0F5C78',   // Deep Nordic Petrol
      spark: '#B44B1E',     // Warm Terracotta-Ochre
      onPrimary: '#FFFFFF',
    },
    semantic: {
      success: '#126B56',   // Mineral Jade
      warning: '#99530A',   // Burnished Amber
      error: '#B42828',     // Quiet Carmine
    },
  },
  botanical: {
    name: 'Sage Mist',
    mode: 'light' as const,
    bg: {
      canvas: '#F2F6F3',
      surface: '#FFFFFF',
      subtle: '#E6EFE9',
    },
    glass: {
      panel: 'rgba(255, 255, 255, 0.74)',
      elevated: 'rgba(255, 255, 255, 0.86)',
      specularBorder: 'rgba(255, 255, 255, 0.95)',
      hairline: 'rgba(16, 43, 34, 0.09)',
      strong: 'rgba(16, 43, 34, 0.20)',
    },
    ink: {
      heading: '#102B22',   // Deep Botanical Pine
      primary: '#203F35',   // Cedar-Slate prose
      secondary: '#436055', // Calm eucalyptus metadata
    },
    accent: {
      primary: '#166353',   // Deep Viridian
      spark: '#AF5218',     // Warm Clay
      onPrimary: '#FFFFFF',
    },
    semantic: {
      success: '#146B45',   // Botanical Emerald
      warning: '#924E0A',   // Warm Ochre
      error: '#B2261C',     // Clean Vermilion
    },
  },
  atelier: {
    name: 'Sunlit Linen',
    mode: 'light' as const,
    bg: {
      canvas: '#FAF7F1',
      surface: '#FFFDF9',
      subtle: '#F2ECE1',
    },
    glass: {
      panel: 'rgba(255, 253, 249, 0.78)',
      elevated: 'rgba(255, 253, 249, 0.90)',
      specularBorder: 'rgba(255, 255, 255, 0.95)',
      hairline: 'rgba(29, 35, 54, 0.09)',
      strong: 'rgba(29, 35, 54, 0.20)',
    },
    ink: {
      heading: '#1D2336',   // Deep Indigo-Ink
      primary: '#2E3245',   // Warm Ink-Slate prose
      secondary: '#524F4B', // Archival stone metadata
    },
    accent: {
      primary: '#264985',   // Archival Slate-Indigo
      spark: '#A64A16',     // Burnished Sienna
      onPrimary: '#FFFDF9',
    },
    semantic: {
      success: '#166547',   // Forest Sage
      warning: '#8F4A0C',   // Golden Ochre
      error: '#B2261C',     // Crimson Ink
    },
  },
  dawn: {
    name: 'Soft Quartz',
    mode: 'light' as const,
    bg: {
      canvas: '#FAF5F7',
      surface: '#FFFFFF',
      subtle: '#F3EBEF',
    },
    glass: {
      panel: 'rgba(255, 255, 255, 0.78)',
      elevated: 'rgba(255, 255, 255, 0.88)',
      specularBorder: 'rgba(255, 255, 255, 0.95)',
      hairline: 'rgba(37, 26, 54, 0.09)',
      strong: 'rgba(37, 26, 54, 0.20)',
    },
    ink: {
      heading: '#251A36',   // Deep Aubergine-Ink
      primary: '#352849',   // Refined Dusk-Slate prose
      secondary: '#584B6B', // Soft graphite-plum metadata
    },
    accent: {
      primary: '#45378C',   // Muted Iris-Indigo
      spark: '#A6244F',     // Rosewood
      onPrimary: '#FFFFFF',
    },
    semantic: {
      success: '#116B5D',   // Jade Teal
      warning: '#994A08',   // Warm Amber
      error: '#B42424',     // Clean Crimson
    },
  },
  midnight: {
    name: 'Midnight Ocean',
    mode: 'dark' as const,
    bg: {
      canvas: '#0C131C',
      surface: '#131C28',
      subtle: '#1B2736',
    },
    glass: {
      panel: 'rgba(19, 28, 40, 0.78)',
      elevated: 'rgba(27, 39, 54, 0.88)',
      specularBorder: 'rgba(255, 255, 255, 0.13)',
      hairline: 'rgba(242, 245, 248, 0.10)',
      strong: 'rgba(242, 245, 248, 0.22)',
    },
    ink: {
      heading: '#F2F5F8',   // Luminous Alabaster
      primary: '#DDE6EF',   // Crisp Frost-Slate prose
      secondary: '#B4C4D6', // Calm Silver-Mist metadata
    },
    accent: {
      primary: '#7DC4E8',   // Glacial Mist
      spark: '#E6B86A',     // Champagne Gold
      onPrimary: '#09131F',
    },
    semantic: {
      success: '#62DFAD',   // Mineral Mint
      warning: '#F4C558',   // Warm Amber
      error: '#FF9A9A',     // Soft Coral
    },
  },
} as const;

export type ThemeId = keyof typeof themes;

export const typography = {
  fonts: {
    display: '"Instrument Serif", Georgia, serif',
    sans: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
  scalePx: {
    title: 40,
    section: 26,
    body: 16.5,
    ui: 14,
    code: 13.5,
    captionMin: 12,
  },
  lineHeight: {
    title: 1.12,
    section: 1.24,
    body: 1.72,
    code: 1.58,
  },
  maxProseMeasureCh: 64,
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
