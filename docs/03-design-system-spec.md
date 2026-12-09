# 03 — Design System & Interaction Architecture Specification (2026 Frontier Standard)

> **Foundational Mandate:** Design is not cosmetic polish added after engineering. Design *is* the cognitive interface through which human understanding happens. Every typographic decision, contrast ratio, surface hierarchy, and micro-interaction must meet the standard of the finest enduring digital craft (Stripe Press, Linear, Apple HIG, Bartosz Ciechanowski, Edward Tufte, and Rauno Freiberg / Emil Kowalski's interaction engineering discipline).

---

## 1. Visual Philosophy: Quiet Precision & High Data-Ink Ratio

1. **Monochrome Base, Earned Color:** Over 90% of any viewport is calm neutral ground and crisp typography. Color is never decorative; it appears strictly to carry semantic meaning (a verified state, an active focus, a boundary error, or a distinct data series).
2. **Typography Is the Primary Interface:** In a serious learning platform, most of the user's attention is spent reading, tracing, and reasoning. Legibility, rhythm, line length, and optical hierarchy come before chrome.
3. **Zero Gimmicks (Explicit Prohibition List):**
   - **No** low-contrast gray-on-gray body prose or unreadable muted text on tinted surfaces.
   - **No** moving dashed SVG arrows, pulsing status dots, neon glows, or decorative animations.
   - **No** artificial dimmed/blurred "locked" cards (`opacity: 0.4`) blocking the learner from reading naturally.
   - **No** gradient headline text, grid-line backgrounds, purple-on-dark AI clichés, or deeply nested card boxes.
   - **No** artificial mode switches that split reading, thinking, and practicing into disconnected screens.

---

## 2. Dual Contrast & Color Architecture (WCAG 2.2 AA + APCA)

Legacy WCAG 2.1 contrast ratios produce dangerous false positives in Dark Mode (passing colors that cause halation and eye fatigue) and ignore font weight and stroke thickness. Every token pair in our Design System is verified against **both**:
- **WCAG 2.2 Level AA** (legal baseline: ≥4.5:1 normal text, ≥3.0:1 large text & UI controls)
- **APCA (Advanced Perceptual Contrast Algorithm)** (perceptual reality: **Lc ≥ 75** for body prose, **Lc ≥ 60** for secondary metadata/labels, **Lc ≥ 90** for code & dense tables)

### Reference Palette Tokens (Light Editorial Paper & Dark Obsidian Studio)
*Note: Dark mode is never a naive mathematical inversion of light mode—pure `#FFFFFF` on pure `#000000` causes halation; we use calibrated off-white on elevated charcoal.*

| Token Role | Light Editorial (Warm Paper) | Dark Studio (Obsidian) | Contrast Target | Usage Rule |
| :--- | :--- | :--- | :--- | :--- |
| **`bg.canvas`** | `#FAF9F6` | `#111110` | — | Primary page ground; eliminates sterile `#FFF` glare and harsh `#000` halation |
| **`bg.surface`** | `#FFFFFF` | `#181817` | — | Elevated reading panels, interactive simulations, code workbenches |
| **`bg.subtle`** | `#F3F2EE` | `#20201E` | — | Inline code blocks, table headers, interactive control tracks |
| **`border.hairline`** | `rgba(20, 20, 19, 0.10)` | `rgba(255, 255, 255, 0.10)` | Subtle separation | 1px structural dividers; never heavy boxy outlines |
| **`border.strong`** | `rgba(20, 20, 19, 0.22)` | `rgba(255, 255, 255, 0.22)` | ≥3:1 UI boundary | Interactive inputs, focused controls, active figure frames |
| **`ink.primary`** | `#141413` | `#EDEDEC` | APCA Lc > 95 | **All body prose, headings, code, and primary diagram labels** |
| **`ink.secondary`** | `#4A4945` | `#C2C1BB` | APCA Lc ≥ 60 | Captions, section numbers, secondary metadata (**never** body paragraphs) |
| **`accent.primary`** | `#1D4ED8` (Architectural Ink Blue) | `#82BDFF` | WCAG AA + APCA ≥ 60 | Active interactive controls, links, focus rings—single restrained brand accent |
| **`semantic.success`** | `#156D36` | `#4ADE80` | Verified | Passing tests, preserved invariants, verified mastery |
| **`semantic.warning`** | `#92400E` | `#FBBF24` | Caution | Partial matches, trade-off tension, missing invariants |
| **`semantic.error`** | `#B91C1C` | `#FF9999` | Failure | Severed boundaries, failing assertions, diagnosed root causes |

---

## 3. Typographic System & Reading Geometry

| Element | Size | Weight | Line Height | Tracking | Measure / Rules |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Lesson Title (`h1`)** | `30px`–`34px` | `600` | `1.18` | `-0.025em` | Editorial clarity; crisp left alignment |
| **Section Heading (`h2`)** | `20px`–`22px` | `600` | `1.30` | `-0.015em` | Clear visual anchor; generous top margin (`48px`+) |
| **Body Prose** | `16px`–`17px` | `400` | `1.65` | `0` | **Max `65ch` measure**; always `ink.primary`, never muted |
| **UI Controls & Labels** | `13px`–`14px` | `500` | `1.35` | `0` | High contrast; zero tiny sub-12px text anywhere |
| **Code & Numeric Data** | `13.5px`–`14px` | `400`–`500` | `1.55` | `0` | Monospace with `font-variant-numeric: tabular-nums` so numbers never jitter when sliders move |

- **Font Pairing Discipline (Production App):** Maximum 2 families—e.g., **Newsreader / Instrument Serif** (optional editorial display) or **Inter / Geist** (primary sans with optical sizing) + **JetBrains Mono / Geist Mono** (code & metrics).

---

## 4. Interaction & Motion Engineering (Freiberg / Kowalski Discipline)

1. **Instant First, Animated Only With Purpose:**
   - Core pointer hover states, tab switches, and button presses respond **instantly (0ms delay)**—no sluggish trailing transitions.
   - Motion is reserved strictly for **object permanence and physical cause-and-effect** (e.g., a sliding window moving smoothly across tokens, a bar updating to a real calculation, a contextual sheet sliding cleanly from its edge).
2. **Physics & Timing Constraints:**
   - State-change transitions: `150ms–220ms` using `cubic-bezier(0.2, 0.8, 0.2, 1)` (fast out, settled rest—never bouncy/cartoonish).
   - Every animation must be **interruptible** (if a user clicks fast or drags rapidly, the UI follows immediately without queuing animations).
   - Full `prefers-reduced-motion: reduce` support across every component.
3. **Direct Manipulation Standards (Ciechanowski / Tufte):**
   - Every interactive figure computes from a **real underlying algorithm or deterministic simulation** (never fake hardcoded "if option B then 100%" animations).
   - Labels sit **directly on the data** (spatial contiguity)—never separated into distant legends.
   - Numeric readouts use `tabular-nums` so columns stay rock-steady during live slider scrubbing.

---

## 5. Spatial Layout & Multi-Surface Architecture

- **Desktop Canvas (`≥1024px`):**
  - Clean centered editorial column (`65ch` prose, expanding gracefully to `860px` for wide interactive figures/labs) paired with a quiet, collapsible left outline and an on-demand right-hand Contextual Tutor drawer (`380px`) that never compresses or reflows reading typography erratically.
- **Mobile & Narrow Viewports (`360px–768px`):**
  - Single unobstructed column, compact single-row header, horizontally scrollable code/tables, and native bottom/full-height sheet for the Tutor.
- **Automated Design QA in CI:**
  - Every UI component and generated interactive block is checked automatically for: APCA + WCAG 2.2 contrast compliance, zero horizontal overflow at `360px`, zero text <`12px`, keyboard focus visibility, and reduced-motion compliance.
