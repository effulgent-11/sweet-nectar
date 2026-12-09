/**
 * Frozen Multi-Theme Visual Identity System — December 2026 Daylight Liquid Glass Standard
 * Light-first (4 luminous daylight glass themes + 1 optional evening dark theme).
 * Uses rich, deep chromatic inks (Prussian Navy, Deep Pine, Espresso-Indigo, Plum-Navy)
 * rather than dead flat black, paired with semantic learning colors that sync prose directly to visuals.
 * Every ink/surface pair is mathematically verified in tokens.test.ts against BOTH WCAG 2.2 AA and APCA.
 */

export const themes = {
  alabaster: {
    name: 'Alabaster Sky',
    mode: 'light' as const,
    bg: {
      canvas: '#F4F7FB',
      surface: '#FFFFFF',
      subtle: '#E9F0F8',
    },
    glass: {
      panel: 'rgba(255, 255, 255, 0.78)',
      elevated: 'rgba(255, 255, 255, 0.88)',
      specularBorder: 'rgba(255, 255, 255, 0.90)',
      hairline: 'rgba(18, 35, 62, 0.10)',
      strong: 'rgba(18, 35, 62, 0.22)',
    },
    ink: {
      heading: '#12233E',   // Deep Prussian Navy
      primary: '#1E2F4A',   // Crisp Sapphire-Slate prose ink
      secondary: '#42546E', // Airy readable steel metadata
    },
    accent: {
      primary: '#1D4ED8',   // Luminous Sapphire (Vector B / primary action)
      spark: '#B8420C',     // Warm Coral-Amber (Vector A / curiosity spark)
      onPrimary: '#FFFFFF',
    },
    semantic: {
      success: '#0E6B5E',   // Coastal Emerald-Teal
      warning: '#9A4B08',   // Sunlit Amber
      error: '#B91C1C',     // Crisp Crimson
    },
  },
  botanical: {
    name: 'Botanical Mist',
    mode: 'light' as const,
    bg: {
      canvas: '#F2F7F5',
      surface: '#FFFFFF',
      subtle: '#E5F0EC',
    },
    glass: {
      panel: 'rgba(255, 255, 255, 0.78)',
      elevated: 'rgba(255, 255, 255, 0.88)',
      specularBorder: 'rgba(255, 255, 255, 0.90)',
      hairline: 'rgba(17, 42, 38, 0.10)',
      strong: 'rgba(17, 42, 38, 0.22)',
    },
    ink: {
      heading: '#112A26',   // Deep Pine Ink
      primary: '#1C3833',   // Botanical Forest-Slate prose
      secondary: '#3D5954', // Calm eucalyptus metadata
    },
    accent: {
      primary: '#0E6B84',   // Coastal Ocean Teal
      spark: '#B34D0E',     // Marigold Terracotta
      onPrimary: '#FFFFFF',
    },
    semantic: {
      success: '#146C43',   // Botanical Emerald
      warning: '#924D0A',   // Warm Ochre
      error: '#B42318',     // Clean Vermilion
    },
  },
  atelier: {
    name: 'Sunlit Ivory',
    mode: 'light' as const,
    bg: {
      canvas: '#FAF6EE',
      surface: '#FFFDF9',
      subtle: '#F1EAE0',
    },
    glass: {
      panel: 'rgba(255, 253, 249, 0.80)',
      elevated: 'rgba(255, 253, 249, 0.90)',
      specularBorder: 'rgba(255, 255, 255, 0.92)',
      hairline: 'rgba(30, 32, 48, 0.10)',
      strong: 'rgba(30, 32, 48, 0.22)',
    },
    ink: {
      heading: '#1E2034',   // Deep Editorial Indigo-Ink
      primary: '#2A2936',   // Warm Ink-Slate prose
      secondary: '#4E4A47', // Warm archival stone
    },
    accent: {
      primary: '#1E46B8',   // Klein Ultramarine
      spark: '#A84110',     // Burnished Terracotta
      onPrimary: '#FFFDF9',
    },
    semantic: {
      success: '#166547',   // Forest Sage
      warning: '#8F4A0C',   // Golden Ochre
      error: '#B42318',     // Crimson Ink
    },
  },
  dawn: {
    name: 'Dawn Quartz',
    mode: 'light' as const,
    bg: {
      canvas: '#FBF5F7',
      surface: '#FFFFFF',
      subtle: '#F4EAEF',
    },
    glass: {
      panel: 'rgba(255, 255, 255, 0.80)',
      elevated: 'rgba(255, 255, 255, 0.90)',
      specularBorder: 'rgba(255, 255, 255, 0.92)',
      hairline: 'rgba(32, 27, 51, 0.10)',
      strong: 'rgba(32, 27, 51, 0.22)',
    },
    ink: {
      heading: '#201B36',   // Deep Indigo-Plum
      primary: '#2D2742',   // Refined Dusk-Slate prose
      secondary: '#524B68', // Soft graphite-plum metadata
    },
    accent: {
      primary: '#3531A8',   // Royal Indigo
      spark: '#B51745',     // Rose Carmine
      onPrimary: '#FFFFFF',
    },
    semantic: {
      success: '#0F6B60',   // Jade Teal
      warning: '#994A08',   // Warm Amber
      error: '#B91C1C',     // Clean Crimson
    },
  },
  midnight: {
    name: 'Midnight Slate',
    mode: 'dark' as const,
    bg: {
      canvas: '#0F141B',
      surface: '#161D27',
      subtle: '#1F2836',
    },
    glass: {
      panel: 'rgba(22, 29, 39, 0.78)',
      elevated: 'rgba(31, 40, 54, 0.86)',
      specularBorder: 'rgba(255, 255, 255, 0.14)',
      hairline: 'rgba(242, 239, 233, 0.10)',
      strong: 'rgba(242, 239, 233, 0.22)',
    },
    ink: {
      heading: '#F5F3EE',   // Warm Pearl
      primary: '#E8EBF0',   // Soft Ice-Parchment
      secondary: '#BDC5D1', // Crisp Cool Silver
    },
    accent: {
      primary: '#82BDFF',   // Glacial Cerulean
      spark: '#E8B86D',     // Brushed Champagne Gold
      onPrimary: '#08101E',
    },
    semantic: {
      success: '#5CE0A8',   // Jade Emerald
      warning: '#F5C451',   // Warm Amber
      error: '#FF9999',     // Soft Coral
    },
  },
} as const;

export type ThemeId = keyof typeof themes;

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
