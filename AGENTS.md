# AGENTS.md — Permanent Engineering, Learning & Craft Constitution

> **Every AI agent and engineer working in this repository MUST obey these frozen rules.**
> Do not weaken contrast tokens, bypass automated quality gates, or drift from Layer 0 human learning laws. Modifying any frozen contract requires an approved ADR in `docs/adr/`.

---

## 1. Non-Negotiable Layer 0 Laws (Human Learning Bedrock)
Full specification: `docs/constitution/01-human-learning-and-focus.md`
1. **Cognitive Load Budget:** Maximum **1 core mental model** per micro-lesson. Never exceed **150 words** of uninterrupted prose without a visual, interactive anchor, or concrete trace. Maximum **6 active nodes** visible simultaneously per diagram step.
2. **Focus & Generative Flow:** Zero tab-switching required; tactile interactions respond in `< 100ms`; local WASM sandboxes execute in `< 1s`; zero punitive streaks, timers, or dimmed/locked content gates.
3. **Conceptual Change First:** Never open a lesson with a dry dictionary definition. Surface a concrete failure, paradox, or misconception prediction first; require learners to confront and repair flawed mental models (deliberate erring & correction).
4. **Intrinsic Motivation (SDT):** Protect Autonomy, Competence, and Relatedness. No shallow clickbait "hooks" or manipulative gamification.
5. **Memory & Far Transfer:** Every concept must include contrasting multi-context examples, a blind transfer/explain-it-back check, and an FSRS-6 concept-varied review seed.

---

## 2. Non-Negotiable Editorial, Truth & Visual Craft Laws
Full specification: `docs/constitution/02-pedagogy-editorial-and-truth.md` and `docs/benchmarks/golden-taste-anchors.md`
1. **Publishable-Work Editorial Clarity & Zero AI Buzzwords:** Write at publishable-book quality—lucid, graceful, deeply clear, and intellectually respectful (like *The Feynman Lectures*, *Stripe Press*, or *Designing Data-Intensive Applications*). Never overcomplicate with academic stiffness and never dumb down. Never output filler openings (*"In today's fast-paced world"*, *"Let's dive in"*, *"It is important to note"*, *"Unlock the power of"*) and NEVER put clunky AI buzzword labels in the UI (*"Socratic AI Tutor"*, *"Active Companion"*, *"AI-Native Studio"*). The in-app tutor is named **Nandini**.
2. **Progressive Depth:** Every core concept supports `foundational`, `applied`, and `systems` depth layers cleanly without talking down or burying the reader in jargon.
3. **Reading-First Nature Elegance & Dual Contrast Mandate:** Light-first, nature-inspired palettes balancing editorial reading comfort with subtle modern frosted glass and deep chromatic inks (avoid flat-black monotony). Every UI surface/text pair MUST pass BOTH **WCAG 2.2 AA** (≥4.5:1 normal text, ≥3.0:1 UI/large text) AND **APCA perceptual contrast** (`Lc ≥ 75` body prose, `Lc ≥ 60` metadata, `Lc ≥ 90` code/tables). Never use gray-on-gray muted body text.
4. **Forbidden Visual Gimmicks:**
   - NO purple-on-dark AI clichés, NO neon glowing borders, NO gradient headline text, NO background grid/particle meshes, NO third-party logos.
   - NO moving dashed SVG arrows, NO pulsing status dots, NO decorative bounce animations.
   - NO dry HTML tables standing in for genuine spatial/physical interactive visuals.
5. **Epistemic Integrity:** Every code snippet and exercise MUST execute deterministically in CI (reference solution passes, starter fails). Every user-ingested course claim MUST link to a verified source citation anchor.

---

## 3. Mandatory Verification Commands (Run Before Any Completion Claim)
```bash
pnpm test            # Unit tests + APCA/WCAG 2.2 contrast token proof + Course DSL tests
pnpm gate:course     # Validates all courses/fixtures against Schema + Cognitive/Editorial Linters
pnpm typecheck       # Strict TypeScript compilation across all workspaces
```
No PR, UI component, or course module is considered done until **100% of deterministic gates pass** and (for user-facing UI/courses) **all 4 Red-Team Critics score ≥ 9.0 / 10**.

---

## 4. Repository Map
- `docs/constitution/` — Frozen Layer 0 & Layer 1 laws
- `docs/benchmarks/` — Concrete 10/10 vs. 2/10 Golden Taste Anchors
- `docs/adr/` — Architecture Decision Records governing changes to frozen baselines
- `packages/design-tokens/` — Frozen APCA + WCAG 2.2 Light/Dark tokens & contrast verifier
- `packages/schema/` — Frozen Open Course & Interactive Book DSL (TypeScript + Zod)
- `packages/quality-gates/` — Automated `course-lint`, cognitive/editorial checks & critic rubric harness
- `packages/kernel/` — Shared Learning OS Kernel (LearnerProfile, Knowledge Graph, BKT, FSRS-6)
- `packages/visuals/` — Parametric 60fps interactive spatial visualization engines
- `packages/sandbox/` — Browser-native WASM code/HTML/SQL execution worker pool
- `packages/ai-engine/` — Context-aware Socratic Tutor runtime & Multi-Agent Course Compiler
- `courses/` — Flagship courses built inside the exact same Open Course DSL users use
- `apps/web/` — Production Learning OS Web Application

---

## 5. Mandatory Response Protocol — Done With Precision to Get Things Done
Never end a substantive reply with vague passive prompts (*"Let me know what you think"*, *"Take a look and tell me"*). Always close with a sharp, structured **Where We Are & What Next** block engineered for momentum and value:
1. **Current Stage:** Exact phase, progress %, and latest verified commit/gate proof.
2. **Just Completed / Still Open:** 1-line factual reality check (zero fluff).
3. **High-Leverage Next Moves (2–3 concrete numbered options):** State the **Recommended** move (and *why* it moves the needle fastest), call out any exact founder trade-off requiring judgment, and give a crisp 1-word trigger (`1`, `2`, `go`) so execution stays fast and precise.

