# Master Execution Plan, Course Factory & Institutional Governance System

> **Purpose:** This document answers three executive questions with zero ambiguity:
> 1. **Are our phases actually right?** (Avoiding the trap of building an abstract platform blind to real courses *and* avoiding throwaway prototypes.)
> 2. **How do we build the Core Platform AND ensure every single course (flagship + user-generated) is produced to the highest standard?**
> 3. **How do we FREEZE, ENFORCE, and EXHIBIT this system inside Git so it stands the test of time—without the founder ever having to repeat reminders?**

---

## Part 1: Why Naive Phasing Fails — And Our Corrected 5-Phase Co-Evolutionary Plan

### The Trap We Explicitly Avoid
- **Trap A (Courses Before Platform):** Produces messy, inconsistent, one-off demos with ugly styling and unmaintainable code.
- **Trap B (Entire Platform Built Blind Before Any Real Course):** Produces the *wrong* Course DSL, the *wrong* visual primitives, and the *wrong* sandbox APIs because nothing was tested against real AI Engineering, System Design, DSA, and SEO material.

### The Elite Solution: Co-Evolutionary Vertical Architecture (5 Phases · 5 Freeze Gates)

```mermaid
flowchart LR
    P0["PHASE 0<br/>Constitution &<br/>Governance Lock<br/>(Tag v0.1)"] --> P1["PHASE 1<br/>Design Comps, DSL &<br/>Quality Machine<br/>(Tag v0.2)"]
    P1 --> P2["PHASE 2<br/>Core Kernel + Visual Engine<br/>Co-Built With 1 Golden Module<br/>(Tag v0.3)"]
    P2 --> P3["PHASE 3<br/>Course Production Factory:<br/>4 Flagship Courses +<br/>User Material Studio<br/>(Tag v1.0)"]
    P3 --> P4["PHASE 4<br/>Domain Studios &<br/>Company Flywheel<br/>(Languages, Arts, B2B)"]
```

---

### Phase 0 — Institutional Constitution & Governance Lock (`git tag v0.1-constitution`)
*Build the permanent rules of the company inside Git before writing a single feature.*

- **Deliverables:**
  1. **`docs/constitution/01-human-learning-and-focus.md`** — Frozen Layer 0 contract covering all 5 Human Learning pillars (Working Memory, Attention/Deep Focus & Generative Flow, Conceptual Change & Deliberate Erring, Intrinsic Motivation/SDT, Memory/Far Transfer).
  2. **`docs/constitution/02-pedagogy-editorial-and-truth.md`** — Frozen Layer 1 contract (Domain Epistemology rules, Motivated Exposition & 6-level depth, Project Scaffolding Ladder, Epistemic Integrity & Citation rules, Real Learning Outcome KPIs).
  3. **`docs/benchmarks/` (Golden Taste Anchors)** — Concrete **10/10 vs. 2/10 Pass/Fail reference examples** for prose, visual models, interactive exercises, and Socratic tutor dialogue so agents calibrate to concrete truth, never vague adjectives.
  4. **`AGENTS.md` (Repo Root Enforcement)** + **`docs/adr/000-freeze-and-change-control.md`** — Permanent instructions automatically loaded by every future agent, plus the ADR change-control rule governing all frozen contracts.
- **Founder Sign-Off Gate:** You approve and freeze `v0.1-constitution`. From this moment on, you never have to repeat these standards again.

---

### Phase 1 — Visual Identity, Typed Contracts & The Automated Quality Machine (`git tag v0.2-contracts-and-gates`)
*Lock the visual identity, stress-test the Course Format across all 4 launch domains, and build the automated pushback engine BEFORE feature engineering.*

- **Deliverables:**
  1. **Visual Identity & High-Fidelity Design Comps (`docs/design/`):** Actual rendered visual design comps (using high-craft image/design exploration—NOT sloppy HTML prototypes!) covering Home, Living Canvas, Interactive Visual Stage, Project Lab Workbench, Knowledge Constellation, and **Nandini** Drawer in **Nature Daylight Frosted Glass Light** themes and **Midnight Slate Dark**.
  2. **`packages/design-tokens`:** Frozen APCA + WCAG 2.2 AA verified color, typography, spacing, and motion tokens (unit-tested for exact `Lc ≥ 75` / `Lc ≥ 90` contrast).
  3. **`packages/schema` (Open Course & Interactive Book DSL v1):** Typed TypeScript/Zod AST for Courses, Concept Prerequisite DAGs, Misconception Maps, Visual Scene Graphs, 4-Scope Interactive Blocks (`content / settings / user_state / summary`), Sandbox Tests, Project Rubrics, Citations, and `LearnerProfile + BKT/FSRS-6` state.
     - *Critical check:* Stress-tested immediately against **sample concept/lab payloads from ALL FOUR domains** (AI Engineering, System Design, DSA, SEO) so the schema natively fits all four from Day 1.
  4. **`packages/quality-gates` (The Self-Governing Quality Machine):**
     - `pnpm gate:visual` — Playwright renders Light/Dark at `1440px` & `360px`, runs automated **APCA + WCAG 2.2** contrast audit, checks font minimums (`≥12px` UI, `≥16px` body), checks zero horizontal overflow & SVG overlap, and saves screenshot exhibits.
     - `pnpm gate:course` (`course-lint`) — Validates Course DSL schema, runs every code snippet & test suite (confirming reference passes and broken starter fails), enforces Layer 0 cognitive budgets (prose chunk length, active breaks, misconception coverage, zero banned AI clichés), and checks source citations.
     - `pnpm gate:critics` — Automated **4-Critic Red-Team Evaluation Harness** (Human Learning Critic, Staff Domain Practitioner Critic, Visual Craft Critic inspecting rendered screenshots, Simulated Learner Tutor Critic) outputting versioned `scorecards/*.json` with a hard `≥ 9.0 / 10` pass bar.
- **Founder Sign-Off Gate:** You approve the **Visual Design Comps**, **Course DSL**, and watch the **Quality Machine** intentionally reject a bad test fixture and pass a golden fixture → freeze `v0.2-contracts-and-gates`.

---

### Phase 2 — Core Platform Co-Built With 1 Landmark Golden Module (`git tag v0.3-golden-proof`)
*Build the real Learning OS Kernel, Bespoke Visual Engine, Sandbox, and Tutor—co-evolved and battle-tested on ONE complete, production-grade AI Engineering module.*

- **Parallel Platform Workstreams:**
  1. **`apps/web` (Core Learning OS App Shell):** Production React/Next.js + Tailwind/Token shell implementing Home, Living Canvas (seamless Course + Shareable Book view), Knowledge Map, Lab Split-Pane, Focus Shield, and Tutor Drawer—strictly matching the frozen Phase 1 Visual Comps.
  2. **`packages/kernel` (Shared Brain):** `LearnerProfile` (Undergrad/Postgrad/Engineer/Interview + future K–8 extensible), Knowledge Graph Prerequisite DAG + multi-path router, BKT mastery estimator, `ts-fsrs` FSRS-6 memory scheduler, local-first state persistence.
  3. **`packages/visuals` (Bespoke 60fps Visual & Simulation Engine):** Real spatial interactive graphics primitives (Canvas 2D / SVG / WebGL / Mafs / React Flow / `@remotion/player`)—starting with the **Embedding Vector Space & Retrieval Geometry Canvas**, **Attention/Matrix Explorer**, **Pipeline/Topology Flow Engine**, and **Code/State Stepper** (zero dry HTML tables!).
  4. **`packages/blocks` & `packages/sandbox`:** The 8 Universal Interactive Primitives + browser-native WASM Python/JS/SQL/HTML sandbox worker (`Pyodide` + JS worker) with deterministic test runner & AST analyzer feedback.
  5. **`packages/ai-engine` (Context-Aware Tutor Runtime):** Live widget/code state injection, 4-rung Socratic Hint Ladder, anti-sycophancy verification, inline Curiosity Detours, automated simulated-learner eval suite.
- **Co-Built Proof — The Golden Module (AI Engineering Module 1: *Semantic Geometry, Retrieval Integrity & Production Evals*):**
  - Built **100% inside the platform's own Course DSL, Visual Engine, and WASM Sandbox** (zero bespoke hacks!).
  - Includes a genuine 2D interactive embedding vector space, real Python WASM retrieval/BM25/RRF eval coding lab, mapped misconceptions, worked→faded→debug→milestone project sequence, Feynman check, FSRS-6 review generation, and live Tutor.
  - Must pass **100% of `gate:visual` + `gate:course` + ≥ 9/10 across all 4 Red-Team Critics** (self-revising internally before ever surfacing to you).
- **Founder Calibration & Freeze Gate (`v0.3-golden-proof`):** You open the real running app, experience the complete Golden Module + its Exhibition Scorecard, and tune any subtle feel/craft details *once* at the platform level. Once you say *"This is the bar"*, we **freeze the Core Runtime & Golden Module Template**.

---

### Phase 3 — The Systematic Course Factory & Material Studio (`git tag v1.0-platform`)
*Now we unleash speed WITH unbreakable quality—building all 4 Flagship Courses AND the User Material Studio on the exact same frozen assembly line.*

#### How EVERY Single Course Gets Built in the Best Possible Manner (The 5-Stage Course Assembly Line)

```mermaid
flowchart TD
    S1["Stage 1: Domain Epistemology & Blueprint<br/>(Knowledge Graph DAG · Top 15 Misconceptions ·<br/>Visual Scene Plan · Real Capstone & Rubrics)"] --> G1{"Senior Practitioner +<br/>Learning Scientist Review >= 9/10"}
    G1 -- "Reject / Gaps" --> S1
    G1 -- "Approved Blueprint" --> S2["Stage 2: Multi-Agent Module Compilation<br/>(Pedagogue -> Exposition Writer -> Visual Director -><br/>WASM Lab/Test Engineer) -> Typed Course DSL"]
    S2 --> S3["Stage 3: Automated Deterministic Gates<br/>(course-lint · Execute All Code/Tests ·<br/>Playwright APCA/Layout Render · Citation Check)"]
    S3 -- "Any Failure" --> S2
    S3 -- "100% Pass" --> S4["Stage 4: Adversarial 4-Critic Red-Team Council<br/>(Human Learning · Staff SME · Visual Screenshots ·<br/>Simulated Learner Tutor Stress-Test)"]
    S4 -- "Any Score < 9/10 (Max 3 Auto-Revisions)" --> S2
    S4 -- "All Critics >= 9/10" --> S5["Stage 5: Holistic Course Audit + Exhibition Package<br/>(Spiral Continuity · Capstone Readiness ·<br/>Committed Scorecard + Live Preview for Founder)"]
```

#### Parallel Execution Waves in Phase 3
- **Wave 3A — Universal Material Ingestion & Compiler Studio (Maker = Learner Symmetry):**
  - Connectors for **Topic Prompt, PDF (`Docling`/`Marker`), Web URL/Blog (`Crawl4AI`), YouTube Transcripts, and GitHub Repositories (`Tree-sitter` AST)** → grounded citation index → interactive Knowledge Graph preview → runs through the **exact same 5-Stage Assembly Line** so user-built courses & shareable interactive books inherit flagship quality automatically.
- **Wave 3B — Flagship Wave 1 (Parallel):**
  - **AI Engineering (Full Course):** LLM mechanics & tokenization → Embeddings & Semantic Geometry → RAG, Hybrid Search & Reranking → Evals & Observability → Tool Use & Agentic Loops → Fine-Tuning/Post-Training → Inference & Production Systems + Capstone.
  - **System Design (Full Course):** Adds the **Distributed Topology, Traffic & Chaos Simulation Engine** to `packages/visuals` → Storage & Indexing → Caching & Backpressure → Sharding, Replication & Consensus → Reliability & Observability → Large-Scale Case Studies + Staff Design Defense Capstone.
- **Wave 3C — Flagship Wave 2 (Parallel):**
  - **DSA (Full Course):** Adds the **Synchronized Memory, Pointer, Tree & Graph Motion Engine** + adversarial edge-case test generator → Mental Models → Core Structures → Pattern Recognition Frameworks → Graphs/DP/Greedy + Capstone.
  - **SEO (Full Course):** Adds the **Simulated Crawl/Indexation Inspector, SERP Anatomy Lens & Live HTML/Schema Audit Sandbox** → Search Engine Mechanics → Technical SEO → Search Intent & Keyword Systems → Content Architecture & E-E-A-T → Authority & Programmatic Growth + Capstone.
- **Wave 3D — Real Human Learning Validation & Launch Readiness:**
  - Lightweight **5-Learner Real Comprehension & 7-Day Cold Transfer Validation** on flagship modules + empirical lesson difficulty telemetry wired live → freeze `v1.0-platform`.

---

### Phase 4 — Modular Domain Studios & Company Flywheel (Post-v1.0 Expansion)
Because the Learning OS Kernel and Course DSL are frozen and clean:
- **Shareable Interactive Book Publishing & Creator Marketplace (85/15)**
- **B2B Private Repo & Docs → Interactive Onboarding Teams** (tenant isolation, zero-training IP guarantees, SSO)
- **Horizon 2/3 Domain Studios:** *Exam/Interview Arena*, *Human Language Fluency Studio (Voice + Audio)*, *Arts & Music Studio (Ear Trainer + Visual Critique)*, *Embodied Hobbies*, and a kid-safe *Young Explorer Shell*—all plugging into the frozen Kernel without rewriting core software.

---

## Part 2: Standing the Test of Time — The Freeze, Enforcement & Exhibition Protocol

This is how we guarantee **zero quality drift** across months, new engineers, and hundreds of AI agent sessions—without you repeating yourself:

| Mechanism | Concrete Repo Implementation | What It Guarantees Permanently |
| :--- | :--- | :--- |
| **1. Permanent Agent Memory (`AGENTS.md`)** | Root `AGENTS.md` + `.agent/rules/` citing frozen `docs/constitution/` and `docs/benchmarks/`. | Every AI agent that ever opens this repository automatically reads the exact Human Learning laws, APCA contrast minimums, forbidden gimmicks, and required verification commands before touching a file. |
| **2. Versioned Immutable Freeze Tags** | Git annotated tags (`v0.1-constitution`, `v0.2-contracts-and-gates`, `v0.3-golden-proof`, `v1.0-platform`) + protected paths. | Once you sign off a layer, it is frozen. Nobody—human or AI—can silently weaken a learning rule, contrast ratio, or schema field. |
| **3. Explicit ADR Change Control** | `docs/adr/NNN-title.md` required to alter any frozen contract. | Processes *can* evolve when real learner data reveals a better way—but only through an explicit, documented Architectural Decision Record approved by you, never silent slop or drift. |
| **4. Executable CI Enforcement** | GitHub Actions running `pnpm gate:visual` + `pnpm gate:course` + unit/sandbox tests on every PR. | Bad contrast, unreadable fonts, broken code, missing citations, 400-word prose walls, or failing tests **physically cannot merge**. |
| **5. Mandatory Exhibition Package (`exhibits/`)** | Every milestone & compiled module outputs a clean Exhibition Pack: live preview URL/artifact + Light/Dark Desktop/Mobile Playwright screenshots + deterministic gate logs + 4-Critic `scorecard.json` (`≥ 9/10`). | You inspect **real rendered evidence and scores in 2 minutes**, rather than debugging raw code or catching basic mistakes yourself. |
| **6. Empirical Self-Healing Loop** | Production telemetry tracks per-lesson `attempts`, `hint_depth`, `drop_off`, and `30d_retention`. | Any lesson where real humans struggle or fail delayed transfer automatically flags itself for revision through the Course Assembly Line. |

---

## Part 3: Immediate Next Action (Starting Phase 0 Right Now)

Once you confirm this 5-phase plan and governance protocol:
1. We **execute Phase 0 immediately**—creating:
   - `docs/constitution/01-human-learning-and-focus.md` (all 5 Layer 0 pillars as hard, enforceable laws)
   - `docs/constitution/02-pedagogy-editorial-and-truth.md` (Layer 1 standards + Course Assembly Line contract)
   - `docs/benchmarks/golden-taste-anchors.md` (unmistakable 10/10 vs. 2/10 examples for prose, visuals, labs, and tutor turns)
   - `AGENTS.md` & `docs/adr/000-freeze-and-change-control.md`
2. You review and freeze **`v0.1-constitution`**.
3. We immediately move to **Phase 1**: generating high-fidelity **Visual Identity Design Comps** for your approval + scaffolding the monorepo with frozen **APCA Design Tokens**, **4-Domain-Verified Course DSL (`packages/schema`)**, and the **Automated Quality Machine (`packages/quality-gates`)**—then parallelizing Phase 2 & 3 cleanly with an autonomous engineering & review swarm.
