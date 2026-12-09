import { describe, it, expect } from 'vitest';
import {
  themes,
  typography,
  contrastThresholds,
  wcagContrastRatio,
  apcaContrastLc,
} from './index';

describe('Frozen Design Tokens — Dual Contrast Gate (WCAG 2.2 AA + APCA)', () => {
  for (const [mode, t] of Object.entries(themes)) {
    const surfaces = [t.bg.canvas, t.bg.surface, t.bg.subtle];

    it(`${mode}: primary ink passes WCAG >= 4.5 and APCA Lc >= 75 across all surfaces`, () => {
      for (const bg of surfaces) {
        const wcag = wcagContrastRatio(t.ink.primary, bg);
        const lc = apcaContrastLc(t.ink.primary, bg);
        expect(wcag, `${mode} primary ink on ${bg} WCAG`).toBeGreaterThanOrEqual(
          contrastThresholds.wcagNormalTextMin
        );
        expect(lc, `${mode} primary ink on ${bg} APCA Lc`).toBeGreaterThanOrEqual(
          contrastThresholds.apcaBodyProseMinLc
        );
      }
    });

    it(`${mode}: secondary ink passes WCAG >= 4.5 and APCA Lc >= 60 across all surfaces`, () => {
      for (const bg of surfaces) {
        const wcag = wcagContrastRatio(t.ink.secondary, bg);
        const lc = apcaContrastLc(t.ink.secondary, bg);
        expect(wcag, `${mode} secondary ink on ${bg} WCAG`).toBeGreaterThanOrEqual(
          contrastThresholds.wcagNormalTextMin
        );
        expect(lc, `${mode} secondary ink on ${bg} APCA Lc`).toBeGreaterThanOrEqual(
          contrastThresholds.apcaSecondaryMetaMinLc
        );
      }
    });

    it(`${mode}: brand accents and semantic status inks pass dual contrast on primary surfaces`, () => {
      for (const bg of [t.bg.canvas, t.bg.surface]) {
        for (const [label, fg] of Object.entries({
          accentPrimary: t.accent.primary,
          accentSpark: t.accent.spark,
          ...t.semantic,
        })) {
          const wcag = wcagContrastRatio(fg, bg);
          const lc = apcaContrastLc(fg, bg);
          expect(wcag, `${mode} ${label} on ${bg} WCAG`).toBeGreaterThanOrEqual(
            contrastThresholds.wcagNormalTextMin
          );
          expect(lc, `${mode} ${label} on ${bg} APCA Lc`).toBeGreaterThanOrEqual(
            contrastThresholds.apcaSemanticTextMinLc
          );
        }
      }
    });

    it(`${mode}: accent button text passes WCAG >= 4.5 and APCA Lc >= 60`, () => {
      expect(wcagContrastRatio(t.accent.onPrimary, t.accent.primary)).toBeGreaterThanOrEqual(4.5);
      expect(apcaContrastLc(t.accent.onPrimary, t.accent.primary)).toBeGreaterThanOrEqual(60);
    });
  }

  it('enforces Layer 0 typographic minimums (body >= 16px, caption >= 12px, measure <= 72ch)', () => {
    expect(typography.scalePx.body).toBeGreaterThanOrEqual(16);
    expect(typography.scalePx.captionMin).toBeGreaterThanOrEqual(12);
    expect(typography.maxProseMeasureCh).toBeLessThanOrEqual(72);
    expect(typography.maxProseMeasureCh).toBeGreaterThanOrEqual(55);
  });
});
