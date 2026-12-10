import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { apcaContrastLc, wcagContrastRatio } from '@nectar/design-tokens';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:3000';
const CHROME_PATH = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const SCREENSHOT_DIR = path.resolve(process.cwd(), '../../exhibits/screenshots');

const FORBIDDEN_UI_STRINGS = [
  'Socratic AI Tutor',
  'Active Companion',
  'AI-Native Studio',
  'AI Assistant',
  'Open Course DSL',
  'BKT Mastery',
  'FSRS-6',
  'Knowledge Constellation',
  'Sweet Nectar',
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
  themeId: 'alabaster' | 'botanical' | 'midnight',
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
  await page.click(`#theme-swatch-${themeId}`);
  await page.waitForTimeout(180);

  const metrics = await page.evaluate(() => {
    const doc = document.documentElement;
    const bodyStyle = getComputedStyle(document.body);
    const proseEl =
      document.querySelector('.sn-prose-block p') ||
      document.querySelector('.sn-hero-lead') ||
      document.body;
    const proseStyle = getComputedStyle(proseEl);
    const h1El = document.querySelector('h1');
    const h1Style = h1El ? getComputedStyle(h1El) : proseStyle;

    // Inspect minimum visible text size across key UI labels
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
      bodyBg: bodyStyle.backgroundColor,
      proseColor: proseStyle.color,
      proseFontSize: parseFloat(proseStyle.fontSize),
      h1Color: h1Style.color,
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
  if (metrics.proseFontSize < 16) {
    failures.push(`Body prose font size ${metrics.proseFontSize}px < 16px minimum`);
  }
  if (metrics.minLabelFontSize < 11.5) {
    failures.push(`Tiny label font detected: ${metrics.minLabelFontSize}px < 12px minimum`);
  }

  for (const banned of FORBIDDEN_UI_STRINGS) {
    if (metrics.innerText.toLowerCase().includes(banned.toLowerCase())) {
      failures.push(`Forbidden UI buzzword rendered: "${banned}"`);
    }
  }

  const bgHex = rgbStringToHex(metrics.bodyBg);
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
    `PASS  ${label} (${viewport.width}x${viewport.height}, theme=${themeId}, prose=${metrics.proseFontSize}px, overflow=0)`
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

    // 1. Desktop Home — Alabaster Sky (Default)
    results.push(
      await auditPage(page, 'Home · Desktop · Alabaster Sky', `${BASE_URL}/`, { width: 1440, height: 900 }, 'alabaster', 'home-desktop-alabaster.png')
    );

    // 2. Desktop AI Engineering Lesson 1 — Alabaster Sky
    results.push(
      await auditPage(
        page,
        'AI Eng Lesson 1 · Desktop · Alabaster Sky',
        `${BASE_URL}/learn/ai-engineering-module-01/l1-semantic-geometry`,
        { width: 1440, height: 900 },
        'alabaster',
        'lesson1-desktop-alabaster.png'
      )
    );

    // 3. Scroll to Visual Instrument + Open Nandini + Capture Live Instrument & Drawer in Botanical Mist!
    await page.click('#theme-swatch-botanical');
    await page.click('#pred-pred-l1-opt-boundary');
    await page.locator('.sn-visual-instrument').first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'lesson1-visual-botanical.png'), fullPage: false });

    // Open Nandini + Test Blind Quiz & Live Python Lab Execution!
    await page.locator('.sn-lab-workbench').first().scrollIntoViewIfNeeded();
    await page.click('#lab-run-sentence-boundary-chunker-py');
    await page.waitForSelector('.sn-test-row.is-fail', { timeout: 6000 });
    await page.click('text=Compare Reference');
    await page.click('#lab-apply-ref-sentence-boundary-chunker-py');
    await page.waitForSelector('.sn-badge-live:has-text("All 3 Tests Passed")', { timeout: 6000 });
    await page.click('#open-nandini-btn');
    await page.waitForSelector('.sn-nandini-drawer', { timeout: 4000 });
    await page.click('.sn-nandini-drawer button:has-text("Quiz me blind")');
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'lesson1-lab-nandini-botanical.png'), fullPage: false });
    console.log('PASS  Interactive Live Python Lab (Starter FAIL -> Reference PASS) + Nandini Drawer verified');

    // 4. Desktop AI Engineering Lesson 2 (2D Retrieval Neighborhood) — Midnight Slate Dark Mode
    results.push(
      await auditPage(
        page,
        'AI Eng Lesson 2 · Desktop · Midnight Slate',
        `${BASE_URL}/learn/ai-engineering-module-01/l2-hybrid-rrf`,
        { width: 1440, height: 900 },
        'midnight',
        'lesson2-desktop-midnight.png'
      )
    );
    await page.locator('.sn-visual-instrument').first().scrollIntoViewIfNeeded();
    await page.click('text=Hybrid RRF (k=60)');
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'lesson2-neighborhood-midnight.png'), fullPage: false });

    // 5. Desktop Python Lesson 1 (ExecutionFrameTrace Stack/Heap) — Alabaster Sky
    results.push(
      await auditPage(
        page,
        'Python Lesson 1 · Desktop · Alabaster Sky',
        `${BASE_URL}/learn/python-first-principles-module-01/l1-python-mutable-defaults`,
        { width: 1440, height: 900 },
        'alabaster',
        'python-lesson1-desktop.png'
      )
    );
    await page.locator('.sn-visual-instrument').first().scrollIntoViewIfNeeded();
    await page.click('text=Next Step →');
    await page.click('text=Next Step →');
    await page.waitForTimeout(180);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'python-tracer-step3.png'), fullPage: false });

    // 6. Desktop Knowledge Constellation (/map)
    results.push(
      await auditPage(
        page,
        'Knowledge Constellation · Desktop · Alabaster Sky',
        `${BASE_URL}/map`,
        { width: 1440, height: 900 },
        'alabaster',
        'constellation-desktop.png'
      )
    );

    // 7. Mobile 360px Responsive Check (AI Eng Lesson 1)
    results.push(
      await auditPage(
        page,
        'AI Eng Lesson 1 · Mobile 360px · Alabaster Sky',
        `${BASE_URL}/learn/ai-engineering-module-01/l1-semantic-geometry`,
        { width: 360, height: 800 },
        'alabaster',
        'lesson1-mobile-360.png'
      )
    );

    if (results.some((ok) => !ok)) {
      console.error('\nPlaywright Visual & APCA Gate FAILED.');
      process.exit(1);
    }

    console.log('\nAll Playwright Visual, APCA, Mobile 360px, Live Python Lab & Nandini checks PASSED.');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
