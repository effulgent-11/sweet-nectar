# ADR-002 — Sweet Nectar Brand Identity, Visibly Chromatic Ink System, Seamless 3-Pane Workspace & Ground-Up 10-Module AI Engineering Curriculum

- **Status:** Accepted & Enforced
- **Date:** 2026-12-10
- **Supersedes (Design Chrome & Brand Portions):** `ADR-001` (Retains all Layer 0 & Layer 1 Constitutions `v0.1-constitution` and `v0.2-contracts-and-gates` 5-Beat Lesson Anatomy intact)

---

## 1. Context & Founder Decisions

Following live inspection of the Phase 2 build (`1f55a9c`) and interactive prototypes, four foundational refinements were approved before freezing `v0.3-golden-proof`:

1. **Brand Identity (`Sweet Nectar` + Nature Emblem):** Restore the official brand name **`Sweet Nectar`** (retiring temporary `Forma` and removing `Library` / `Learning Studio` labels) paired with bespoke Nano Banana hummingbird/blossom emblems (`apps/web/public/brand/hummingbird-light.webp` & `hummingbird-dark.webp`).
2. **Visibly Chromatic Deep Inks (Zero Flat-Black Monotony):** Default to **Warm Ivory (`atelier`)** with unmistakably tinted deep botanical, navy, indigo, and umber inks (`#114034` Botanical Forest headings, `#1C324A` Prussian Indigo-Slate body prose, `#133566` Deep Sapphire emphasis, `#5D4B3B` Warm Bronze-Umber metadata, `#134A3C` Deep Emerald primary actions), plus matching deep chromatic inks across Sky (`alabaster`), Botanical (`botanical`), Rose (`dawn`), and Midnight (`midnight`). Every pair passes **BOTH WCAG 2.2 AA (≥ 4.5:1) and APCA W3 (`Lc ≥ 75` prose, `Lc ≥ 90` headings/code)**.
3. **Seamless 3-Pane Editorial Workspace:**
   - Razor-slim edge-to-edge **`46px`** hairline top bar (`☰` icon only, Sweet Nectar emblem + clean breadcrumb, `Home`, `Curriculum`, 5 theme dots, `Nandini`).
   - Collapsible per-module accordion left sidebar (`266px` flush rail, only active module expanded by default; collapses cleanly to `0px` with dead-center `720px` reading column).
   - Fixed right **`Nandini`** companion rail (`344px` flush rail on desktop `≥ 1060px`, independent scroll, `New chat` + `Undo`, click-to-ask hooks, zero modal backdrop blocking reading).
4. **Whole-System Orientation First (Rule 0) & Complete 10-Module AI Engineering Curriculum:**
   - Starting Module 01 directly with embeddings/cosine/RRF chunking jumped into the middle of the system without context.
   - AI Engineering now follows a **10-Module / 30-Lesson** ground-up progression verified against Chip Huyen (*AI Engineering*, Ch. 1–10), Andrej Karpathy (*Deep Dive into LLMs*), Anthropic (*Effective Context Engineering* & *Building Effective Agents* + MCP), Hamel Husain & Shreya Shankar (*AI Evals*), and 2026 Multimodal + AI Security/Red-Teaming standards.
   - **Module 01 (`courses/ai-engineering/module-01.json`)** opens from true zero:
     - `1.1` *What Actually Happens When You Talk to an AI?* (5-Layer AI System Map + Next-Token & Temperature Stepper + `sampler.py` Python lab)
     - `1.2` *Tokens, Subwords & Why Models Miscount Letters* (Live BPE Subword Tokenizer + `token_budget.py` Python lab)
     - `1.3` *How Models Are Born: Pre-Training, Post-Training & Reasoning* (3-Stage Model Comparison + Attention Focus + `context_window.py` Python lab)
   - Existing verified Retrieval/Embeddings/Evals module moves cleanly to **Module 03 (`courses/ai-engineering/module-03.json`)** (*Memory & Retrieval — Embeddings, Search & RAG*) with zero work discarded.

---

## 2. Preservation of Frozen Lesson Anatomy & Automated Evals

Every lesson in `courses/` strictly preserves the frozen **5-Beat Lesson Anatomy** (`docs/02-learning-and-craft.md` & `packages/schema/src/index.ts`):
1. **Tension & Ask** (`prose` `≤ 150w` + Ask-Before-Show `prediction_checkpoint`)
2. **Show Visually** (`visual_scene`, `≤ 6` active nodes, spatial labels embedded)
3. **Publishable Exposition** (`depth_explanation` with inline `Foundational` · `Applied` · `Systems` tiers)
4. **Try Hands-On** (`lab_exercise` verified via real Python 3 execution: starter FAILS, reference PASSES 100%)
5. **Transfer & Spark** (`transfer_check` + `≥ 2` declared `misconceptions` + `≥ 2` concept-varied FSRS-6 `reviewSeeds`)

Enforced continuously via `pnpm test`, `pnpm gate:course`, `pnpm typecheck`, `pnpm gate:visual`, and the 4-Critic Red-Team Exhibition Scorecard (`≥ 9.0 / 10` per critic).
