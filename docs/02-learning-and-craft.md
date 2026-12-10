# 02 — Pedagogical, Editorial & Interactive Architecture Specification

> **Purpose:** Operationalizes our frozen Layer 0 & Layer 1 Constitutions ([`docs/constitution/01-human-learning-and-focus.md`](./constitution/01-human-learning-and-focus.md), [`02-pedagogy-editorial-and-truth.md`](./constitution/02-pedagogy-editorial-and-truth.md)) into concrete lesson anatomy, publishable-work writing rules, visual modality selection, hands-on labs, and **Nandini's** tutoring playbook across flagship courses (**AI Engineering, System Design, DSA, SEO, Programming Languages**) and user-ingested courses.

---

## 1. Anatomy of Every Micro-Lesson (The 5-Beat Rhythm)

A micro-lesson teaches **exactly 1 core mental model** (`maxCoreModels = 1`) in **6–12 minutes**. Every lesson moves cleanly through 5 beats without artificial lockouts or dimmed gates:

```mermaid
flowchart LR
    B1["Beat 1: TENSION & ASK (Concrete failure + prediction)"] --> B2["Beat 2: SHOW VISUALLY (Manipulable model / tracer)"]
    B2 --> B3["Beat 3: PUBLISHABLE EXPOSITION (Foundational · Applied · Systems)"]
    B3 --> B4["Beat 4: TRY HANDS-ON (Trace / repair / build in-browser)"]
    B4 --> B5["Beat 5: TRANSFER & SPARK (Blind check + FSRS-6 seed)"]
```

| Beat | Time Budget | Pedagogical Goal | Enforced Rule |
| :--- | :--- | :--- | :--- |
| **1. Tension & Ask** | 30–60 sec | Clear attention residue with a concrete failure, paradox, or runtime surprise; require an active prediction *before* explaining (`LAW-3.2`). | Never open with a dictionary definition or AI cliché. |
| **2. Show Visually** | 1–2 min | Reveal the invisible mechanism with a manipulable spatial instrument or execution frame tracer (`≤ 6` active nodes). | Learner must be able to *manipulate or step* the real model, never stare at a dry table. |
| **3. Publishable Exposition** | 2–3 min | Deliver clean, enduring book-grade writing with inline **`Foundational` · `Applied` · `Systems`** depth switching. | Hard ceiling of **150 words** per uninterrupted prose block (`LAW-1.2`). |
| **4. Try Hands-On** | 2–4 min | Apply and repair the concept inside an in-browser live practice lab (Python, JS/TS, SQL, HTML audit, architecture simulation) with deterministic tests. | Feedback fires in `< 100ms` UI / `< 1s` sandbox; diagnoses *why* an attempt failed. |
| **5. Transfer & Spark** | 1 min | Blind transfer or explain-it-back check verifying structural understanding without parroting wording (`LAW-5.1`), plus optional Curiosity Detours. | Feeds BKT mastery and schedules 2+ concept-varied FSRS-6 review prompts (`LAW-5.3`). |

---

## 2. Publishable-Work Editorial Standard & Progressive Depth

Every lesson is held to the standard of **landmark technical publishing** (*The Feynman Lectures*, *Stripe Press*, *Designing Data-Intensive Applications*)—lucid, graceful, deeply clear, and intellectually respectful. Never overcomplicate with stiff academic prose, and never dumb down.

### 2.1 The 3 Canonical Depth Tiers (`packages/schema`)
Every `depth_explanation` block ships cleanly across three tiers, backed internally by our 6-step concreteness-fading arc (`Tension → Mental Model → Concrete Trace → Mechanism/Code → Trade-offs/Failures → Frontier`):

| Tier | Schema Key | Purpose | Example (*AI Engineering: Hybrid Retrieval*) | Example (*Python: Mutable Default Arguments*) |
| :--- | :--- | :--- | :--- | :--- |
| **Foundational** | `foundational` | Clear mental model + grounded contrast before heavy notation | Preserve whole sentences when splitting, then blend exact-word search (BM25) with meaning search (vectors) so neither error codes nor paraphrases slip through. | Python binds a function's default argument object **once** when `def` runs—not on every call—so a default list `[]` acts as shared memory across calls. |
| **Applied** | `applied` | Production mechanism, idiomatic code, and concrete numbers | Recursive structural splitting with 15–25% overlap; parallel BM25 + HNSW fan-out fused via `RRF(d) = 1/(k + r_bm25) + 1/(k + r_vec)` with `k = 60`. | Use the sentinel pattern `def append_log(entry, bucket=None): bucket = [] if bucket is None else bucket` so each call allocates a fresh list unless the caller passes one explicitly. |
| **Systems** | `systems` | Math, runtime internals, latency/memory budgets, and failure boundaries | Centroid dilution vs. discourse severance; rank-based RRF avoids brittle score calibration while adding `< 1ms` merge overhead after ~25ms parallel fan-out. | Default values live in the function object's `__defaults__` tuple in heap memory; mutating an element updates the same `id()` pointer across stack frames—unlike immutable defaults or closure cells. |

### 2.2 Strict Anti-Slop & Clarity Checklist
- **Earn every abstraction:** Show the concrete failure or example first, extract the invariant second, name the formal concept third.
- **Teach by contrast:** Pair where a mechanism excels with a crisp case where it breaks—and for programming languages, contrast against languages in the learner's `domainBackgrounds` when available.
- **Zero banned clichés (`[CI-GATE]`):** Reject *"In today's fast-paced world"*, *"Let's dive in"*, *"Unlock the power of"*, *"Plays a crucial role"*, *"Game-changer"*, *"It is important to note that"*.
- **Clean typography & rhythm:** Tight 2–4 line paragraphs, deliberate word choice, zero filler transitions.

---

## 3. Visual Craft & Modality Selection

Visuals exist solely to **make invisible structure and dynamics directly touchable**—never as decoration.

| Concept Structure | Required Visual Archetype (`packages/schema`) | Why |
| :--- | :--- | :--- |
| **Semantic similarity, clustering, retrieval geometry** | `embedding_space_2d` / Polar Vector Explorer | Exposes direction vs. magnitude and neighborhood drift spatially. |
| **Distributed traffic, queues, sharding, hotspots** | `distributed_topology` / `consistent_hash_ring` | Makes tail latency, failover, and key remapping immediately tangible. |
| **Programming language execution (Python/JS/Rust/SQL)** | `execution_frame_trace` | Reveals stack frames, name-to-object heap bindings, closures, and logical evaluation order (the Notional Machine). |
| **Pointers, arrays, trees, graphs, DP tables** | `memory_pointer_trace` / `tree_graph_stepper` | Synchronizes invariant preservation directly with memory state transitions. |
| **Search engine crawling, canonicals, SERP mechanics** | `crawl_index_graph` / `serp_anatomy_lens` | Turns invisible bot crawl directives and render paths into clear visual causality. |
| **Parameter trade-offs & model attention weights** | `parameter_curve` / `attention_matrix` | Direct scrubbing builds quantitative intuition in seconds. |

### Non-Negotiable Visual Rules
1. **Spatial Contiguity (Mayer):** Labels live directly on or beside visual elements—never detached into distant numbered legends.
2. **Prose-to-Diagram Color Sync:** Key semantic terms in prose share exact chromatic tokens with their corresponding diagram elements.
3. **Working-Memory Ceiling (`LAW-1.3`):** Maximum **6 active nodes** visible simultaneously per step; complex systems step progressively.
4. **Zero Gimmicks:** No moving dashed SVG arrows, no pulsing status dots, no blurry static AI diagrams, no dry HTML tables posing as interactive models.

---

## 4. Hands-On Interactivity & Project Scaffolding

### 4.1 The 8 Universal Active Primitives
1. **Prediction Checkpoint** (*Ask before Show*)
2. **Misconception-Mapped Diagnosis** (every distractor maps to a declared misconception in `ConceptNodeSchema`)
3. **Execution / Notional Machine Tracer** (step forward/back through stack frames, pointers, or request hops and predict state *k*)
4. **Spot-the-Failure Mission** (click the severed chunk, mutable default bug, bottleneck node, or rogue `noindex` tag)
5. **Live Parameter Explorer** (adjust real inputs and observe real mathematical/system outcomes)
6. **Parsons Logic & Architecture Builder** (assemble reasoning steps without boilerplate friction)
7. **Live In-Browser Practice Lab** (`python` via Pyodide WASM, `javascript`/`typescript` worker, `sql`, `html_audit`, `architecture_sim`—with deterministic edge-case tests and optional **AST/idiom checks** for programming languages)
8. **Blind Transfer / Explain-It-Back Check** (tests structural invariants on a fresh surface context)

### 4.2 The 5-Rung Project Autonomy Ladder (`scaffoldingRung`)
1. `worked` — Complete subgoal-labeled reference solution explaining *why* each decision exists.
2. `faded` — 70% constructed; learner supplies the decisive invariant or logic step.
3. `debug_repair` — Broken concrete artifact failing realistic edge cases; learner diagnoses and repairs it.
4. `milestone` — Combines a module's mental models under explicit latency, correctness, or idiom constraints.
5. `capstone` — Open-ended system/tool brief → plan review with **Nandini** → build → adversarial test suite & rubric critique.

---

## 5. Nandini — Personal Tutor Playbook (`packages/ai-engine`)

The personal tutor is named **Nandini**. Never display clunky AI labels (*"Socratic AI Tutor"*, *"Active Companion"*, *"AI-Native Studio"*) anywhere in the UI.

Nandini is deeply context-aware: she receives the learner's **active lesson, live visual parameters, current code/stack step, failing test names, and `LearnerProfile`**.

### 5.1 Calibrated 4-Rung Hint Ladder (Enforced Deterministically in `planTutorTurn`)
- **Rung 1 — Conceptual Nudge (`conceptual_nudge`):** Direct attention to the exact live symptom (never spoils on Turn 1, even if demanded).
- **Rung 2 — Narrow Scope (`narrow_scope`):** Isolate the single line, variable, chunk boundary, or parameter causing the failure (`direct_coach` cadence enters here).
- **Rung 3 — Worked Parallel Analogy (`worked_parallel_analogy`):** Walk through an analogous micro-example or reveal half the repair.
- **Rung 4 — Clear Show + Transfer Variant (`direct_show_plus_transfer`):** Prevent frustrating infinite loops—show the exact repair clearly, explain *why*, and immediately present a fresh transfer variant so real competence is verified.

### 5.2 Hard Pedagogical Guardrails
- **Anti-Sycophancy:** Never praise flawed reasoning to sound polite; test broken models gently against a concrete counter-example.
- **Contrastive Background Awareness:** When teaching a technical language (e.g., Python) to a learner with another language in `domainBackgrounds` (e.g., JavaScript or Java), highlight exact mental-model contrasts cleanly.
- **Concise, Respectful Voice:** 2–4 crisp sentences by default, colleague-to-colleague tone, zero fluff.
- **Curiosity Detours:** Genuine tangent questions (*"Wait, how does Python store `__defaults__` on the function object?"*) open as clean inline detour cards without burning hint rungs and preserve a 1-click return.

---

## 6. Automated 10-Point Publication Gate

Every lesson—flagship or user-compiled—must pass all 10 criteria before publication (`packages/quality-gates` + 4-Critic Red-Team Council ≥ `9.0/10`):
1. Opens with concrete tension or runtime surprise—never a dry definition or cliché.
2. Enforces **Ask-Before-Show** prediction before formal `depth_explanation`.
3. Includes at least one manipulable `visual_scene` (`≤ 6` active nodes, spatial labels embedded).
4. Zero uninterrupted prose blocks `> 150` words.
5. Complete `foundational` · `applied` · `systems` layers in publishable-book prose.
6. Every concept declares `≥ 2` canonical misconceptions (`LAW-3.1`).
7. Every hands-on lab runs deterministically in CI (reference passes 100%, non-worked starter fails cleanly).
8. User-ingested courses attach verified `SourceCitation` anchors to every prose block.
9. Ends with a blind `transfer_check` testing structural invariants (`LAW-5.1`).
10. Defines `≥ 2` concept-varied FSRS-6 `reviewSeeds` (`LAW-5.3`).
