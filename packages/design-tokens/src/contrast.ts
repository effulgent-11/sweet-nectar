/**
 * Dual Contrast Engine: WCAG 2.2 Relative Luminance + APCA W3 (0.0.98G-4g)
 * Ensures every foreground/background token pair is mathematically verified
 * against both legal compliance (WCAG 2.2 AA) and perceptual readability (APCA).
 */

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid 6-digit hex color: ${hex}`);
  }
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

/** WCAG 2.2 Relative Luminance (0..1) */
export function wcagLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const chan = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
}

/** WCAG 2.2 Contrast Ratio (1..21) */
export function wcagContrastRatio(fgHex: string, bgHex: string): number {
  const l1 = wcagLuminance(fgHex);
  const l2 = wcagLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

/**
 * APCA W3 0.0.98G-4g Perceptual Lightness Contrast (Lc)
 * Returns absolute Lc magnitude (0..108) for ergonomic threshold verification.
 */
export function apcaContrastLc(fgHex: string, bgHex: string): number {
  const toY = (hex: string) => {
    const { r, g, b } = hexToRgb(hex);
    return (
      0.2126729 * Math.pow(r / 255, 2.4) +
      0.7151522 * Math.pow(g / 255, 2.4) +
      0.072175 * Math.pow(b / 255, 2.4)
    );
  };

  let txtY = toY(fgHex);
  let bgY = toY(bgHex);

  const blkThrs = 0.022;
  const blkClmp = 1.414;
  if (txtY < blkThrs) txtY += Math.pow(blkThrs - txtY, blkClmp);
  if (bgY < blkThrs) bgY += Math.pow(blkThrs - bgY, blkClmp);

  if (Math.abs(bgY - txtY) < 0.0005) return 0;

  let sapc = 0;
  let outputContrast = 0;

  if (bgY > txtY) {
    // Dark text on light background (BoW)
    sapc = (Math.pow(bgY, 0.56) - Math.pow(txtY, 0.57)) * 1.14;
    outputContrast = sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  } else {
    // Light text on dark background (WoB)
    sapc = (Math.pow(bgY, 0.65) - Math.pow(txtY, 0.62)) * 1.14;
    outputContrast = sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
  }

  return Number(Math.abs(outputContrast).toFixed(1));
}
