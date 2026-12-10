# 03 — Design System & Interaction Architecture Specification

> **Foundational Mandate:** Design is not cosmetic polish added after engineering. Design *is* the cognitive interface through which deep reading, spatial intuition, and calm focus occur. Our aesthetic strikes a refined middle ground: **reading-first editorial elegance** paired with **subtle, modern frosted daylight glass** and **nature-inspired palettes** using rich, deep chromatic inks rather than flat-black monotony.
>
> **Executable Token Source of Truth:** [`packages/design-tokens/src/index.ts`](../packages/design-tokens/src/index.ts) (21/21 automated WCAG 2.2 AA + APCA unit tests).

---

## 1. Visual Philosophy: Reading-First Nature Elegance & Subtle Frosted Glass

1. **Light-First, Nature-Inspired Calm:** Learners read and think best on serene daylight grounds inspired by natural light and paper (*Alabaster Sky*, *Botanical Mist*, *Sunlit Ivory*, *Dawn Quartz*), paired with an optional low-halation evening mode (*Midnight Slate*).
2. **Deep Chromatic Inks (No Flat-Black Monotony):** Headlines and body prose use calibrated deep chromatic inks—Prussian Navy, Deep Pine, Editorial Indigo-Ink, and Deep Indigo-Plum—that preserve book-grade crispness (`APCA Lc ≥ 90` headings, `Lc ≥ 75` prose) while giving the page quiet warmth and life.
3. **Subtle Modern Frosted Glass:** Elevated interactive panels, floating controls, and the **Nandini** drawer use gentle translucent daylight glass (`rgba(255,255,255,0.78–0.90)` with fine `1px` specular highlights and soft backdrop blur)—never heavy opaque chrome and never glassy clutter that compromises legibility.
4. **Prose-to-Diagram Semantic Color Synchronization:** Key semantic terms in prose share exact chromatic tokens with their corresponding vectors, nodes, or stack frames in the adjacent interactive instrument (3Blue1Brown / Mayer signaling), letting learners cross-reference word and diagram instantaneously.
5. **Typography Is the Primary Interface:** Reading comfort, generous whitespace, calm rhythm, and optical hierarchy come before chrome.
6. **Zero Gimmicks & Zero AI Buzzwords (Explicit Prohibition List):**
   - **No** low-contrast gray-on-gray body prose or unreadable muted text on tinted surfaces.
   - **No** moving dashed SVG arrows, pulsing status dots, neon glows, or decorative bounce animations.
   - **No** artificial dimmed/blurred "locked" cards (`opacity: 0.4`) blocking the learner from reading naturally.
   - **No** gradient headline text, background grid/particle meshes, purple-on-dark AI clichés, or deeply nested card boxes.
   - **No** clunky AI UI labels (*"Socratic AI Tutor"*, *"Active Companion"*, *"AI-Native Studio"*) and **no** third-party brand logos. The personal tutor is simply named **Nandini**.

---

## 2. Dual Contrast & Multi-Theme Color Architecture (WCAG 2.2 AA + APCA)

Legacy WCAG 2.1 contrast ratios produce false positives in Dark Mode (passing harsh colors that cause halation and eye fatigue) and ignore font weight and polarity. Every ink/surface pair across all 5 themes is mathematically verified in CI (`packages/design-tokens/src/tokens.test.ts`) against **both**:
- **WCAG 2.2 Level AA:** `≥ 4.5:1` normal text, `≥ 3.0:1` large text and interactive boundaries.
- **APCA W3 (`0.0.98G-4g`):** `Lc ≥ 75` body prose and headings, `Lc ≥ 60` secondary metadata/labels, `Lc ≥ 58` semantic status inks.

### Canonical 5-Theme Palette Matrix (Synced 1:1 with `packages/design-tokens`)

| Token Role | **Alabaster Sky** *(Default)* | **Botanical Mist** | **Sunlit Ivory** | **Dawn Quartz** | **Midnight Slate** *(Evening)* |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`bg.canvas`** | `#F4F7FB` | `#F2F7F5` | `#FAF6EE` | `#FBF5F7` | `#0F141B` |
| **`bg.surface`** | `#FFFFFF` | `#FFFFFF` | `#FFFDF9` | `#FFFFFF` | `#161D27` |
| **`bg.subtle`** | `#E9F0F8` | `#E5F0EC` | `#F1EAE0` | `#F4EAEF` | `#1F2836` |
| **`glass.panel`** | `rgba(255,255,255,0.78)` | `rgba(255,255,255,0.78)` | `rgba(255,253,249,0.80)` | `rgba(255,255,255,0.80)` | `rgba(22,29,39,0.78)` |
| **`ink.heading`** | `#12233E` *(Prussian Navy)* | `#112A26` *(Deep Pine)* | `#1E2034` *(Indigo-Ink)* | `#201B36` *(Indigo-Plum)* | `#F5F3EE` *(Warm Pearl)* |
| **`ink.primary`** | `#1E2F4A` *(Sapphire-Slate)* | `#1C3833` *(Forest-Slate)* | `#2A2936` *(Warm Ink-Slate)* | `#2D2742` *(Dusk-Slate)* | `#E8EBF0` *(Ice-Parchment)* |
| **`ink.secondary`** | `#42546E` | `#3D5954` | `#4E4A47` | `#524B68` | `#BDC5D1` |
| **`accent.primary`** | `#1D4ED8` *(Sapphire)* | `#0E6B84` *(Ocean Teal)* | `#1E46B8` *(Ultramarine)* | `#3531A8` *(Royal Indigo)* | `#82BDFF` *(Glacial Cerulean)* |
| **`accent.spark`** | `#B8420C` *(Coral-Amber)* | `#B34D0E` *(Terracotta)* | `#A84110` *(Burnished Ochre)* | `#B51745` *(Rose Carmine)* | `#E8B86D` *(Champagne Gold)* |
| **`semantic.success`** | `#0E6B5E` | `#146C43` | `#166547` | `#0F6B60` | `#5CE0A8` |
| **`semantic.warning`** | `#9A4B08` | `#924D0A` | `#8F4A0C` | `#994A08` | `#F5C451` |
| **`semantic.error`** | `#B91C1C` | `#B42318` | `#B42318` | `#B91C1C` | `#FF9999` |

*Evening dark mode is never a naive inversion to pure `#000000` / `#FFFFFF`; `#0F141B` ground with `#E8EBF0` ink prevents halation during extended night reading.*

---

## 3. Typographic System & Reading Geometry

| Element | Font Family | Size | Weight | Line Height | Measure / Rules |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Lesson Title (`h1`)** | `Newsreader` / `Instrument Serif` | `34px` | `600` | `1.15` | Editorial poise, `-0.02em` tracking, crisp left alignment |
| **Section Heading (`h2`)** | `Newsreader` / `Inter` | `22px` | `600` | `1.28` | Clear visual anchor; generous top breathing room (`48px`+) |
| **Body Prose** | `Inter` | `17px` | `400` | `1.65` | **Max `66ch` measure**; always `ink.primary`, never muted |
| **UI Controls & Labels** | `Inter` | `14px` | `500` | `1.35` | High contrast; zero text below `12px` anywhere (including SVG labels) |
| **Code & Numeric Data** | `JetBrains Mono` | `14px` | `400–500` | `1.55` | `font-variant-numeric: tabular-nums` so live readouts never jitter |

---

## 4. Interaction & Motion Engineering

1. **Instant First, Motion Only for Cause-and-Effect:**
   - Hover states, theme switches, depth toggles, and button presses respond in **0ms** (`hoverMs: 0`)—no sluggish trailing effects.
   - Smooth transitions (`180ms` state changes, `220ms` drawer glide, `cubic-bezier(0.2, 0.8, 0.2, 1)`) serve strictly to preserve object permanence when dragging vectors, stepping stack frames, or opening **Nandini**.
   - Every animation is immediately **interruptible** and respects `prefers-reduced-motion: reduce`.
2. **Direct Manipulation & Spatial Contiguity (Ciechanowski / Mayer / Tufte):**
   - Every interactive figure computes from a **real underlying algorithm or deterministic model** (never hardcoded fake slides).
   - Labels live **directly on or beside** the visual elements they describe—never hidden in detached legends.
   - Live metrics use `tabular-nums` so numbers remain rock-steady while scrubbing.

---

## 5. Spatial Layout & Multi-Surface Architecture

- **Desktop Canvas (`≥ 1024px`):**
  - Clean centered editorial column (`66ch` prose expanding cleanly to `880px` for wide visual instruments and live practice labs), flanked by a quiet collapsible outline rail on the left and **Nandini's** frosted glass drawer (`380px`) on the right that opens smoothly without erratic text reflow.
  - Top bar stays calm and single-row: course breadcrumb, subtle 5-dot nature theme switcher, and **Nandini** trigger—zero marketing clutter.
- **Mobile & Narrow Viewports (`360px–768px`):**
  - Single unobstructed column, compact single-row header, horizontally scrollable code blocks, and clean bottom/full-height sheet for **Nandini**.
- **Automated Design QA in CI (Phase 2 Playwright Gate):**
  - Renders actual `apps/web` screens in real Chromium at `1440px` & `360px` across light and dark themes, verifying live APCA + WCAG 2.2 contrast, zero horizontal overflow, minimum font sizes (`≥ 12px` labels, `≥ 16px` prose), zero forbidden UI strings, and saved screenshot exhibits.
