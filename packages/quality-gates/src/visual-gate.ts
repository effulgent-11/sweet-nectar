import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { apcaContrastLc, wcagContrastRatio } from '@nectar/design-tokens';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:3000';
const CHROME_PATH = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const SCREENSHOT_DIR = path.resolve(process.cwd(), '../../exhibits/screenshots');

// ADR-002 forbidden UI strings: zero AI buzzwords, zero retired Forma/Library/Learning Studio labels
const FORBIDDEN_UI_STRINGS = [
  'Socratic AI Tutor',
  'Active Companion',
  'AI-Native Studio',
  'AI Assistant',
  'Open Course DSL',
  'BKT Mastery',
  'FSRS-6',
  'Knowledge Constellation',
  'Learning Studio',
  'Forma',
  'By the end of this lesson',
];

function rgbStringToHex(rgb: string): string | null {
  const m = rgb.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return null;
  const r = Number(m[1]).toString(16).padStart(2, '0');
  const g = Number(m[2]).toString(16).padStart(2, '0');
  const b = Number(m[3]).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`;
}

async function auditPage(
  page: import('playwright-core').Page,
  label: string,
  url: string,
  viewport: { width: number; height: number },
  themeId: 'atelier' | 'alabaster' | 'botanical' | 'midnight',
  screenshotFile: string
) {
  await page.setViewportSize(viewport);
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.removeAllListeners('console');
  page.removeAllListeners('pageerror');
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.goto(url, { waitUntil: 'networkidle' });
  const swatch = page.locator(`#theme-swatch-${themeId}`);
  if (await swatch.isVisible()) {
    await swatch.click();
  } else {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), themeId);
  }
  await page.waitForTimeout(180);

  const metrics = await page.evaluate(() => {
    const doc = document.documentElement;
    const centerEl = document.querySelector('#sn-center-stage');
    const bgEl = centerEl ?? document.body;
    const bgStyle = getComputedStyle(bgEl);
    const proseEl =
      document.querySelector('.sn-prose-block p') ||
      document.querySelector('.sn-home-lead') ||
      document.body;
    const proseStyle = getComputedStyle(proseEl);
    const h1El = document.querySelector('h1');
    const h1Style = h1El ? getComputedStyle(h1El) : proseStyle;
    const topbarEl = document.querySelector('.sn-topbar');
    const topbarHeight = topbarEl ? topbarEl.getBoundingClientRect().height : 0;
    const brandEl = document.querySelector('.sn-brand');
    const rightEl = document.querySelector('.sn-topbar-right');
    const topbarOverlap =
      brandEl && rightEl
        ? brandEl.getBoundingClientRect().right > rightEl.getBoundingClientRect().left - 2
        : false;

    const labelSizes: number[] = [];
    document.querySelectorAll('p, a, button, span, label, text').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && el.textContent && el.textContent.trim().length > 0) {
        const fsPx = parseFloat(getComputedStyle(el).fontSize);
        if (!Number.isNaN(fsPx)) labelSizes.push(fsPx);
      }
    });

    return {
      overflowX: doc.scrollWidth > doc.clientWidth + 1,
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      surfaceBg: bgStyle.backgroundColor,
      proseColor: proseStyle.color,
      proseFontSize: parseFloat(proseStyle.fontSize),
      h1Color: h1Style.color,
      topbarHeight,
      topbarOverlap,
      minLabelFontSize: labelSizes.length ? Math.min(...labelSizes) : 14,
      innerText: document.body.innerText,
    };
  });

  const failures: string[] = [];
  if (consoleErrors.length > 0) failures.push(`Console errors: ${consoleErrors.join('; ')}`);
  if (pageErrors.length > 0) failures.push(`Page errors: ${pageErrors.join('; ')}`);
  if (metrics.overflowX) {
    failures.push(`Horizontal overflow detected: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`);
  }
  if (metrics.topbarHeight < 40 || metrics.topbarHeight > 54) {
    failures.push(`Slim 46px topbar violated: measured ${metrics.topbarHeight}px`);
  }
  if (metrics.topbarOverlap) {
    failures.push(`Topbar brand collided with right action group at ${viewport.width}px`);
  }
  if (metrics.proseFontSize < 16) {
    failures.push(`Body prose font size ${metrics.proseFontSize}px < 16px minimum`);
  }
  if (metrics.minLabelFontSize < 11.5) {
    failures.push(`Tiny label font detected: ${metrics.minLabelFontSize}px < 12px minimum`);
  }

  for (const banned of FORBIDDEN_UI_STRINGS) {
    const escaped = banned.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\b`, 'i');
    if (re.test(metrics.innerText)) {
      failures.push(`Forbidden UI string rendered: "${banned}"`);
    }
  }

  const bgHex = rgbStringToHex(metrics.surfaceBg);
  const proseHex = rgbStringToHex(metrics.proseColor);
  const h1Hex = rgbStringToHex(metrics.h1Color);
  if (bgHex && proseHex && h1Hex) {
    const proseLc = Math.abs(apcaContrastLc(proseHex, bgHex));
    const proseWcag = wcagContrastRatio(proseHex, bgHex);
    const h1Lc = Math.abs(apcaContrastLc(h1Hex, bgHex));
    if (proseLc < 75) failures.push(`Live APCA prose contrast Lc=${proseLc.toFixed(1)} < 75 (${proseHex} on ${bgHex})`);
    if (proseWcag < 4.5) failures.push(`Live WCAG prose contrast ${proseWcag.toFixed(2)}:1 < 4.5:1`);
    if (h1Lc < 75) failures.push(`Live APCA heading contrast Lc=${h1Lc.toFixed(1)} < 75 (${h1Hex} on ${bgHex})`);
  }

  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, screenshotFile),
    fullPage: false,
  });

  if (failures.length > 0) {
    console.error(`FAIL  ${label}`);
    for (const f of failures) console.error(`      ${f}`);
    return false;
  }

  console.log(
    `PASS  ${label} (${viewport.width}x${viewport.height}, theme=${themeId}, topbar=${metrics.topbarHeight}px, prose=${metrics.proseFontSize}px, overflow=0)`
  );
  return true;
}

async function main() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });

  try {
    const context = await browser.newContext();
    const page = await context.newPage();

    const results: boolean[] = [];

    // 1. Desktop Home — Warm Ivory Default (atelier)
    results.push(
      await auditPage(
        page,
        'Home · Desktop · Warm Ivory',
        `${BASE_URL}/`,
        { width: 1440, height: 900 },
        'atelier',
        'home-desktop-ivory.png'
      )
    );

    // 2. Desktop AI Engineering Module 01 Lesson 1.1 (Five-Layer AI System) — Warm Ivory 3-Pane Workspace
    results.push(
      await auditPage(
        page,
        'AI Eng 1.1 · Desktop · Warm Ivory 3-Pane',
        `${BASE_URL}/learn/ai-engineering-module-01/l1-five-layer-ai-system`,
        { width: 1440, height: 900 },
        'atelier',
        'lesson1-1-desktop-ivory.png'
      )
    );

    // Verify fixed right Nandini rail + collapsible sidebar dead-center geometry (diffPx <= 2)
    await page.click('#toggle-sidebar-btn');
    await page.waitForTimeout(150);
    const centerMetrics = await page.evaluate(() => {
      const stage = document.querySelector('#sn-center-stage')?.getBoundingClientRect();
      const col = document.querySelector('#sn-lesson-column')?.getBoundingClientRect();
      const nandini = document.querySelector('.sn-nandini-rail')?.getBoundingClientRect();
      const sidebar = document.querySelector('#sn-left-sidebar');
      if (!stage || !col || !nandini) return { ok: false, diffPx: 999, sidebarGone: !sidebar, nandiniVisible: !!nandini };
      const stageMid = stage.left + stage.width / 2;
      const colMid = col.left + col.width / 2;
      return {
        ok: Math.abs(stageMid - colMid) <= 2 && !sidebar && nandini.width >= 300,
        diffPx: Math.abs(stageMid - colMid),
        sidebarGone: !sidebar,
        nandiniVisible: nandini.width >= 300,
      };
    });
    if (!centerMetrics.ok) {
      console.error(`FAIL  Sidebar collapse centering failed: diffPx=${centerMetrics.diffPx.toFixed(1)}, sidebarGone=${centerMetrics.sidebarGone}`);
      results.push(false);
    } else {
      console.log(`PASS  Sidebar collapse dead-center verified (diffPx=${centerMetrics.diffPx.toFixed(1)}, fixed right Nandini rail active)`);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'lesson1-1-collapsed-ivory.png'), fullPage: false });
    }
    await page.click('#toggle-sidebar-btn');
    await page.waitForTimeout(120);

    // Capture 5-Layer SVG Signal-Flow Schematic in Lesson 1.1
    await page.locator('.sn-visual-instrument').nth(1).scrollIntoViewIfNeeded();
    await page.waitForTimeout(160);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'lesson1-1-svg-schematic.png'), fullPage: false });

    // 3. Desktop AI Engineering Lesson 1.3 (Glass-Box Softmax + Live Python 3 Lab + Fixed Nandini!)
    results.push(
      await auditPage(
        page,
        'AI Eng 1.3 · Desktop · Warm Ivory',
        `${BASE_URL}/learn/ai-engineering-module-01/l3-next-token-and-temperature`,
        { width: 1440, height: 900 },
        'atelier',
        'lesson1-3-softmax-ivory.png'
      )
    );
    await page.locator('#predict-next-token-btn').scrollIntoViewIfNeeded();
    await page.click('#predict-next-token-btn');
    await page.waitForTimeout(160);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'lesson1-1-visual-stepper.png'), fullPage: false });

    await page.locator('.sn-lab-workbench').first().scrollIntoViewIfNeeded();
    await page.click('#lab-run-temperature-softmax-sampler-py');
    await page.waitForSelector('.sn-test-row.is-fail', { timeout: 6000 });
    await page.click('text=Compare Reference');
    await page.click('#lab-apply-ref-temperature-softmax-sampler-py');
    await page.waitForSelector('.sn-badge-live:has-text("All 5 Tests Passed")', { timeout: 6000 });
    await page.click('.sn-nandini-rail button:has-text("Quiz me blind")');
    await page.waitForTimeout(180);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'lesson1-1-lab-nandini-ivory.png'), fullPage: false });
    console.log('PASS  Live Python 3 Softmax Lab (Starter FAIL -> Reference 5/5 PASS) + Fixed Right Nandini Rail verified');

    // 3b. Medium pane (960x820) — verify Nandini stays visible side-by-side!
    await page.setViewportSize({ width: 960, height: 820 });
    await page.goto(`${BASE_URL}/learn/ai-engineering-module-01/l1-five-layer-ai-system`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(160);
    const midNandiniOk = await page.evaluate(() => {
      const nan = document.querySelector('.sn-nandini-rail')?.getBoundingClientRect();
      return !!nan && nan.width >= 280 && document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
    });
    if (!midNandiniOk) {
      console.error('FAIL  Medium pane (960px) hid Nandini or overflowed horizontally');
      results.push(false);
    } else {
      console.log('PASS  Medium pane (960x820) keeps Nandini docked side-by-side with 0 horizontal overflow');
    }

    // 4. Desktop AI Engineering Lesson 1.2 (BPE Subword Tokenizer) — Night Mode (midnight)
    results.push(
      await auditPage(
        page,
        'AI Eng 1.2 · Desktop · Night Mode',
        `${BASE_URL}/learn/ai-engineering-module-01/l2-tokens-and-subwords`,
        { width: 1440, height: 900 },
        'midnight',
        'lesson1-2-bpe-midnight.png'
      )
    );
    await page.locator('.sn-visual-instrument').nth(1).scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'lesson1-2-bpe-visual-midnight.png'), fullPage: false });

    // 4b. Desktop AI Engineering Lesson 1.5 (Self-Attention Spotlight + Context Tray) — Warm Ivory
    results.push(
      await auditPage(
        page,
        'AI Eng 1.5 · Desktop · Warm Ivory',
        `${BASE_URL}/learn/ai-engineering-module-01/l5-context-window-and-attention`,
        { width: 1440, height: 900 },
        'atelier',
        'lesson1-5-attention-ivory.png'
      )
    );
    await page.locator('.sn-visual-instrument').first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'lesson1-5-attention-spotlight.png'), fullPage: false });

    // 5. Desktop Preserved Module 03 Lesson 3.2 (Hybrid RRF Retrieval Neighborhood) — Morning Sky (alabaster)
    results.push(
      await auditPage(
        page,
        'AI Eng 3.2 · Desktop · Morning Sky',
        `${BASE_URL}/learn/ai-engineering-module-03/l2-hybrid-rrf`,
        { width: 1440, height: 900 },
        'alabaster',
        'lesson3-2-rrf-sky.png'
      )
    );

    // 6. Desktop Python Lesson 1.1 (Execution Frame Tracer) — Sage Mist (botanical)
    results.push(
      await auditPage(
        page,
        'Python 1.1 · Desktop · Sage Mist',
        `${BASE_URL}/learn/python-first-principles-module-01/l1-python-mutable-defaults`,
        { width: 1440, height: 900 },
        'botanical',
        'python-1-1-botanical.png'
      )
    );

    // 7. Desktop Curriculum & Concept Map Hub (/curriculum) — Warm Ivory
    results.push(
      await auditPage(
        page,
        'Curriculum Hub · Desktop · Warm Ivory',
        `${BASE_URL}/curriculum`,
        { width: 1440, height: 900 },
        'atelier',
        'curriculum-desktop-ivory.png'
      )
    );

    // 8. Mobile 360px Responsive Check (AI Eng 1.1 — Warm Ivory)
    results.push(
      await auditPage(
        page,
        'AI Eng 1.1 · Mobile 360px · Warm Ivory',
        `${BASE_URL}/learn/ai-engineering-module-01/l1-five-layer-ai-system`,
        { width: 360, height: 800 },
        'atelier',
        'lesson1-1-mobile-360.png'
      )
    );

    if (results.some((ok) => !ok)) {
      console.error('\nPlaywright Visual & APCA Gate FAILED.');
      process.exit(1);
    }

    console.log('\nAll Playwright Visual, APCA, Chromatic Ink, 3-Pane Centering, Live Python 3 Lab & Mobile 360px checks PASSED.');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
