# 04 — Phase 2 Technical Architecture & Golden Module Blueprint

> **Purpose:** Locks every concrete engineering and curriculum decision for **Phase 2 (`v0.3-golden-proof`)** before writing application code—ensuring `apps/web`, `packages/visuals`, `packages/sandbox`, `packages/kernel`, and **Nandini** (`packages/ai-engine`) co-evolve cleanly on real content rather than throwaway demos.

---

## 1. Production Web App (`apps/web`)

- **Framework & Toolchain:** Next.js (App Router) + React 19 + TypeScript (strict mode) inside the existing `pnpm` monorepo.
- **Token-Driven Theme Engine:** Generates CSS custom properties directly from [`packages/design-tokens`](../packages/design-tokens/src/index.ts)—zero hardcoded hex values in components. Ships all 5 APCA-verified themes live (*Alabaster Sky* default, *Botanical Mist*, *Sunlit Ivory*, *Dawn Quartz*, and evening *Midnight Slate*) with instant `0ms` switching and persisted preference.
- **Three Unified Surfaces (Human-Inspired, Clear, Balanced Minimalism — Inspiring to Learn & Study):**
  1. **`/` (Home — Calm Study Library):** Resume card restoring exact mental context, 3-minute FSRS-6 Memory Warm-Up (appears only when concepts are due), **AI Engineering** featured as the headline flagship track alongside **Python First Principles** (multi-domain proof) and queued tracks (**System Design**, **DSA**, **SEO**), plus the Universal Study Input Bar (Phase 3 compiler entry point).
  2. **`/learn/[courseId]/[lessonId]` (The Living Canvas — Unified Learning & Study Space):** Serene `66ch` reading column expanding cleanly to `880px` for wide visual instruments and live labs; inline `Foundational` · `Applied` · `Systems` depth toggle; prose-to-diagram hover color sync; **active study empowerment tools** (inline passage bookmarks/notes + 1-click **"Quiz me blind"** with **Nandini**); collapsible outline rail; one-click **Shareable Interactive Book** clean view; and **Nandini's** subtle frosted glass drawer (`380px`).
  3. **`/map` (Knowledge Constellation):** Interactive prerequisite DAG powered by `@nectar/kernel` showing Mastered / In Progress / Due for Refresh / Up Next states, cross-domain bridges, and Goal Path switcher (*Deep Mastery*, *Career Build*, *Interview Sprint*, *Quick Reference*).
- **Local-First Persistence (`LearnerStore` Interface):**
  - Phase 2 persists `LearnerProfile`, BKT mastery states, FSRS-6 review schedules, lab code drafts, and active theme locally (`IndexedDB` / `localStorage`) so the product runs immediately with zero account/backend friction.
  - Designed behind an async `LearnerStore` repository interface so Phase 3 swaps in Postgres/cloud sync with zero UI rewrites.

---

## 2. Reusable 60fps Visual Engine (`packages/visuals`)

Every visual scene renders strictly from `VisualSceneSchema` (`activeNodeCount ≤ 6`, `spatialLabelsEmbedded: true`) and emits structured state summaries (`onStateChange(summary)`) directly to **Nandini** so she always sees what the learner is touching.

### Phase 2 Instruments
| Component | Schema Archetype | What the Learner Manipulates Live | Domains Served Immediately |
| :--- | :--- | :--- | :--- |
| **`SemanticVectorExplorer`** | `embedding_space_2d` (polar mode) | Drag Vector A / Vector B angles & magnitudes on a polar coordinate plane; watch live cosine similarity vs. Euclidean distance (`tabular-nums`) and prose-to-diagram hover color sync. | AI Engineering |
| **`EmbeddingNeighborhoodCanvas`** | `embedding_space_2d` (retrieval mode) | Drag a live query across real projected document clusters, toggle **Dense Vector** vs. **BM25** vs. **Hybrid RRF**, and watch why exact identifiers like `ERR_409` fail dense search yet snap to Rank #1 under RRF. | AI Engineering, Search/SEO |
| **`ExecutionFrameTrace`** | `execution_frame_trace` | Step forward/back through live **Call Stack Frames → Heap Objects** (showing exact memory IDs, `__defaults__` tuples, reference arrows, and mutated lists side-by-side with highlighted code lines). | **Python & Programming Languages**, DSA, AI Engineering |

*(Phase 3 cleanly registers `ConsistentHashRing`, `DistributedTopology`, `TreeGraphStepper`, and `CrawlIndexGraph` into the exact same `<VisualSceneRenderer />` registry.)*

---

## 3. In-Browser Live Practice Lab (`packages/sandbox`)

A unified `SandboxRunner` executes real code safely inside the learner's own browser tab (`< 1s`, zero local install, near-\$0 compute cost, 1-click reset, strict timeout guard):

- **Python Runtime (`Pyodide` WebAssembly Web Worker):** Executes real Python 3 inside an isolated Web Worker—powering **AI Engineering**, **Python Programming Language**, and **DSA** labs natively in-browser with deterministic test assertions and structured pass/fail diffs.
- **JavaScript / TypeScript Runtime (Isolated Web Worker):** Sandboxed worker execution with strict execution timeout for JS/TS and DSA exercises.
- **Declarative Audit & Sim Runtimes (`html_audit`, `architecture_sim`, `sql`):** Deterministic TypeScript evaluators (with SQLite WASM / sql.js ready for SQL language tracks).
- **Optional AST / Idiom Feedback Hook (`idiomChecks`):** For programming-language labs, inspects code patterns alongside behavioral tests (e.g., catching mutable default arguments `def f(x=[]):`, verifying `is None` identity checks, or nudging clear Pythonic idioms).

---

## 4. Nandini Runtime (`packages/ai-engine`)

- **Strict Identity & Zero UI Buzzwords:** Exported via `TUTOR_IDENTITY` (`name: 'Nandini'`). Never renders *"Socratic AI Tutor"*, *"Active Companion"*, *"AI-Native Studio"*, or third-party logos.
- **Deterministic Core + Optional LLM Adapter:**
  - Every turn passes through `planTutorTurn(ctx)` first—enforcing Turn-1 anti-spoiler, anti-sycophancy, 4-rung Hint Ladder capping (with mandatory transfer variant at Rung 4), inline Curiosity Detours, and contrastive `domainBackgrounds` adaptation (e.g., contrasting Python against JavaScript or Java).
  - Ships with a **zero-API-key local contextual responder** driven by the lesson's declared misconceptions, live widget state, and failing tests so Phase 2 works completely offline/locally—paired with a clean server-route provider hook (`ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY`) strictly constrained by `TutorPlan` when an API key is present.

---

## 5. Golden Curriculum Proof Inside Phase 2 (100% Open Course DSL)

All content lives strictly as validated Course DSL JSON verified by `pnpm gate:course` (zero hardcoded lesson pages):

### Track A — Flagship Golden Module: AI Engineering Module 1
**`courses/ai-engineering/module-01/` — *Semantic Geometry, Retrieval Integrity & Production Evals***

| Lesson | Single Core Mental Model (`LAW-1.1`) | Opening Misconception Confronted | Interactive Visual | Live Python Lab (`scaffoldingRung`) |
| :--- | :--- | :--- | :--- | :--- |
| **1.1** *Why High Cosine Similarity Still Retrieves the Wrong Answer* | Direction vs. magnitude & structural chunk boundary integrity | *"Temperature=0 stops RAG hallucinations"* (when `NOT` was sliced off upstream) | `SemanticVectorExplorer` (polar angle + prose color sync) | `faded`: Repair sentence-aware chunker preserving negation qualifiers |
| **1.2** *When Meaning Misses Exact Identifiers* | Dense semantic proximity vs. lexical IDF & Reciprocal Rank Fusion | *"Dense vector search strictly outperforms keyword search on every query"* | `EmbeddingNeighborhoodCanvas` (live `ERR_409` query drag + BM25/RRF toggle) | `debug_repair`: Repair `rrf_score` & hybrid merger passing 5 production edge cases |
| **1.3** *Evaluating Retrieval Before Touching Prompts* | Separating retrieval recall from generation via deterministic golden evals | *"Prompt tuning fixes silent chunking regressions"* | `ExecutionFrameTrace` (step-through eval trace showing Recall@k & MRR shift) | `milestone`: Build a deterministic `Recall@k` + `MRR` regression gate catching degraded chunk configs |

### Track B — Programming Language Vertical Proof: Python First Principles (Lesson 1)
**`courses/python-first-principles/module-01/` — *Name Binding, Mutability & Default Arguments***
- Proves in Phase 2 that **Programming & Technical Languages** run natively on the exact same Learning OS—not as an afterthought:
  - **Opening Surprise:** User B's audit log mysteriously contains User A's events despite zero global variables.
  - **Visual:** Live `ExecutionFrameTrace` showing `func.__defaults__` in heap memory vs. per-call stack frames.
  - **Lab (`debug_repair` + `idiomChecks`):** Real Python WASM repair using the `None` sentinel + `is None` identity check (preserving explicit empty-list mutation).
  - **Nandini Contrastive Transfer:** Automatically contrasts Python's definition-time binding against JavaScript/Java if present in `LearnerProfile.domainBackgrounds`.

---

## 6. Phase 2 Exit Criteria (`v0.3-golden-proof`)

Phase 2 is complete ONLY when all four proofs pass automatically:
1. **`pnpm gate:all` 100% Green:** `typecheck`, all Vitest unit + APCA contrast tests, and `course-lint` passing all fixtures + the full AI Engineering Golden Module + Python First Principles lesson (proving every Python reference solution passes and every starter fails).
2. **Real-Browser Playwright Visual & APCA Gate (`pnpm gate:visual`):** Runs headless Chromium against the actual running `apps/web` at `1440px` & `360px` in Light (*Alabaster Sky* / *Botanical Mist*) and Dark (*Midnight Slate*), asserting live APCA contrast, zero horizontal overflow, minimum font sizes (`≥ 12px` labels, `≥ 16px` body), zero forbidden AI buzzwords or third-party logos, and saving real screenshots.
3. **4-Critic Red-Team Exhibition Scorecard:** Committed `exhibits/golden-module-scorecard.json` scoring `≥ 9.0 / 10` across all 4 critics.
4. **Founder Live Inspection:** You review the real running app and real Playwright screenshots before we tag `v0.3-golden-proof` and unleash the Phase 3 Course Factory.
