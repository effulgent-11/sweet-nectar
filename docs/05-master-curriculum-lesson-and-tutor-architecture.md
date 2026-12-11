# 05 — Master Curriculum Research, Multi-Archetype Lesson Craft, Nandini & Adaptability Architecture

> **Status:** Complete Founder Blueprint (Synthesized by 3-Specialist Architecture Swarm + 2025–2026 Frontier Research Audit)
> **Compatibility:** 100% additive to `docs/constitution/01-human-learning-and-focus.md`, `02-pedagogy-editorial-and-truth.md`, `02-learning-and-craft.md`, and `ADR-002`. Zero prior learning-science laws are weakened; 6 real structural drifts caught in the codebase are explicitly repaired below.

---

## 1. End-to-End Master System Diagram

```mermaid
flowchart TB
    subgraph S1["PHASE A · LARGE-SCALE AUTHORITATIVE RESEARCH"]
        R1["1. Scope & Competency Target\n(Floor -> Ceiling, Domain Epistemology)"]
        R2["2. 3-Tier Source Acquisition\nTier 1: Canonical Books/RFCs/Papers (w=1.0)\nTier 2: Incident Postmortems + OSS Code + Staff Rubrics (w=0.85)\nTier 3: Syllabi + SO/GH Confusion Clusters (w=0.50)"]
        R3["3. Citation-Anchored Claims + Misconception Mining\n(>=15-30 Real Misconceptions, Conflict Regimes,\nVolatility TTLs: 45d / 90d / 180d / 365d)"]
        R4["4. Independent Research Auditor (gate:research)\nCompleteness Matrix + 6-Axis Production Cross-Cut +\nHidden Novice Prerequisite Audit"]
        R1 --> R2 --> R3 --> R4
    end

    subgraph S2["PHASE B · CURRICULUM ARCHITECTURE & SPLITTING CALCULUS"]
        C1["Rule 0: Whole-System Map (4-6 Layers)\nLesson 1.1 orients the whole machine first"]
        C2["5-Level Decomposition\nDomain -> Pillars -> Modules (4C/ID Task Classes)\n-> Subtopics -> Atomic Concepts (1:1 Micro-Lessons)"]
        C3["Quantitative Splitting Calculus (CLI, TC, MD, PFO, KT, RFA)\n0 (JIT Card) | 1 (Single) | 2-3 (Cluster) | 4-5 (Module) | >5 (Split 2 Modules)"]
        C4["Unified Cross-Module KST Prerequisite DAG\nBackward Design Outcomes + Evidence First (gate:blueprint)"]
        C1 --> C2 --> C3 --> C4
    end

    subgraph S3["PHASE C · MULTI-ARCHETYPE LESSON SCULPTURE (PARALLEL AGENTS)"]
        L1["Select Exact Archetype (7 Shapes)\nA. Whole-System Orientation  B. Conceptual Change/Paradox\nC. Mechanism Derivation      D. Worked-to-Faded Lab\nE. Production Postmortem     F. Architecture Trade-Off Matrix\nG. Synthesis Capstone & Interleaved Fluency"]
        L2["Parallel Authoring Pods\nEditorial Writer (<=140w/150w, 3 Depth Tiers)\nVisual Director (<=6 Nodes, Mayer 12 Principles)\nLab Engineer (Subtle Starter Bug -> Reference PASS)"]
        L3["Automated Quality Machine (Zero LLM)\ngate:course (13 checks) + gate:visual (Chromium APCA/360px)\n+ 4-Critic Red-Team Council (>=9.0/10) + Localized Repair Loop"]
        L1 --> L2 --> L3
    end

    subgraph S4["PHASE D · LIVE LEARNING RUNTIME (NANDINI + 6-DIM ADAPTABILITY)"]
        N1["Inner Loop (Per-Turn Nandini)\nTelemetry -> Slip/Misconception/Wheel-Spinning Classifier\n-> Deterministic 12-Mode Move Planner -> Grounded Context\n-> LLM Voice -> Anti-Spoiler/Anti-Sycophancy/Factuality Gate"]
        N2["Outer Loop (Lifelong Kernel)\nKST 90s Diagnostic Placement + Hint-Discounted BKT\n+ FSRS-6 Fresh-Variant Recall + 5 Goal Projections\n+ Empirical Self-Healing Telemetry back to Factory"]
        N1 <--> N2
    end

    S1 --> S2 --> S3 --> S4
    N2 -. "High-friction lesson telemetry (n>=30)" .-> S3
```

---

## 2. Continuity Audit: What Happened to Our Earlier Learning-Science Research?

Nothing from Stage 0 (`stage0_human_learning_and_ecosystem.md`) or Layer 0/1 Constitutions (`01-human-learning-and-focus.md`, `02-pedagogy-editorial-and-truth.md`, `02-learning-and-craft.md`) was discarded. An honest code-level audit identified **6 exact drifts/gaps** to repair cleanly in Phase 3:

1. **Cross-Module DAG Severance:** `CourseSchema` currently validates one module file at a time, forcing `courses/ai-engineering/module-03.json` to set `"prerequisites": []` instead of linking back to Module 01. **Repair:** Add `CurriculumManifestSchema` wrapping `module-01..N.json` under one unified cross-module KST DAG.
2. **Depth Tier Label Drift:** Lock **`Foundational` · `Applied` · `Systems`** consistently across schema, UI, and skills (retiring inconsistent `Intuition / Practice / Under the Hood` wording).
3. **Prose Ceiling Drift (`140w` vs `150w`):** Lock **`140 words`** as authoring target (CI warning) and **`150 words`** as hard CI block (`LAW-1.2`).
4. **Optional Misconception Wiring & `LAW-3.3` Gap:** Make wrong prediction distractors validate against declared `concept.misconceptions[]`, and enforce `>= 1` `debug_repair` lab per module in CI.
5. **Forward-Reference Leak Prevention:** Add `introducedTerms[]` on every `ConceptNode` and scan Lesson `k` prose in CI so no term introduced in lessons `> k` leaks early.
6. **Flagship Epistemic Provenance & Freshness TTL Enforcement:** Anchor flagship factual/numeric claims to `DomainResearchDossier` `claimAnchorIds[]` and enforce volatility TTLs (`45d / 90d / 180d / 365d`) in CI rather than only checking user-ingested courses.

---

## 3. Large-Scale Authoritative Research Protocol (Before Naming a Single Module)

No curriculum outline may be created until a verified **`DomainResearchDossier.json`** passes `gate:research`:

### 3.1 Three-Tier Source Acquisition & Weighting
| Tier | Weight | Minimum Quota | Required Sources | Role |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1 · Primary Canonical Authority** | `1.00` | `3–5` | Landmark textbooks (e.g., Huyen, Kleppmann, CLRS), formal RFCs/specs, official docs (Python Data Model, Google Search Central), foundational papers, creator deep dives (Karpathy, Anthropic) | Ground truth for invariants & formal mechanisms |
| **Tier 2 · Production Practitioner Evidence** | `0.85` | `5–10` | `>= 2` public outage postmortems + `>= 2` open-source codebases read at code level (e.g., `vLLM`, `CPython`, `PostgreSQL`) + `>= 1` Staff/Principal hiring rubric | Failure modes, latency/memory/cost bounds, real idioms, hiring bar |
| **Tier 3 · Cross-Verification & Confusion Mining** | `0.50` | `4–8` | University syllabi (Stanford/MIT/CMU), `roadmap.sh`, top StackOverflow/GitHub "why does X happen?" confusion clusters, benchmark suites | Empirical misconceptions & blind-spot discovery (never sole factual source) |

### 3.2 Claim Grounding, Conflict Resolution, Freshness & Completeness Audit
- **Verbatim Citation Anchors:** Every factual claim attaches `{ sourceId, tier, locator, verbatimQuote, accessedAtIso }`.
- **Conflict Resolution Law:** When two Tier 1/2 authorities disagree, never blend them into vague mush—emit a `contested_tradeoff` naming `regimeA` (where A wins), `regimeB` (where B wins), and the `tieBreakerMetric`.
- **Empirical Misconception Quota (`>= 15–30` per domain):** Mined directly from postmortems, StackOverflow/GitHub confusion clusters, PR/interview rejections, and live learner telemetry.
- **Claim-Level Volatility TTLs:** `volatile_spec` (**45d** — API/MCP/pricing), `production_practice` (**90d** — RAG/evals/serving/SEO), `runtime_idiom` (**180d** — Python/TS/Rust/DB), `evergreen_invariant` (**365d** — math/distributed invariants/notional machines).
- **3-Way Blind-Spot Audit (Independent `research-auditor`):**
  1. *Cross-Source Union Completeness Matrix:* Every topic in `>= 2` Tier 1/2 sources (or `1` Tier 1 + Staff rubric) must be explicitly `included` or `explicitly_deferred` with rationale—zero silent omissions.
  2. *6-Axis Production Cross-Cut:* Verify coverage of Failure Modes, Evals/Testing, Latency/Memory/Cost Economics, Security/Adversarial Abuse, Observability/Ops, and Edge Cases.
  3. *Hidden Novice Prerequisite Audit:* Flag every term experts use casually without defining -> route either to an earlier Foundation Lesson or an inline Just-in-Time primer (`LAW-2.3`).

---

## 4. Domain Decomposition & Quantitative Subtopic Splitting Calculus

### 4.1 Five-Level Curriculum Hierarchy
1. **Domain (Full Course):** Owns Rule 0 Whole-System Map (`4–6` layers), `DomainResearchDossier`, Master KST DAG, and Domain Capstone (`3–5` Pillars, `6–12` Modules, `24–45` lessons for flagship; `1–3` Modules for focused user uploads).
2. **Pillar:** Cohesive capability cluster anchored to `1–2` layers of the Whole-System Map.
3. **Module (4C/ID Whole-Task Class · `25–45 min`, hard cap `<= 60 min`, `2–5` lessons):** Declares Backward Design outcomes (observable practitioner verbs only: `predict`, `diagnose`, `repair`, `implement`, `trace`, `benchmark`, `defend` — banning vague `understand`/`learn about`) and climbs `worked/faded -> debug_repair [mandatory] -> milestone`.
4. **Subtopic:** Practitioner problem area sized strictly by the **Splitting Calculus** below.
5. **Atomic Concept <-> 1:1 Micro-Lesson (`6–12 min`, `LAW-1.1`):** Exactly 1 core mental model, `>= 2` misconceptions (`>= 3` for Threshold Concepts), `>= 2` FSRS-6 review seeds, optional inline `jitProceduralCards[]` & `partTaskDrills[]`.

### 4.2 Exact Subtopic Splitting Calculus (Zero Skimming, Zero Bloat)
Every candidate subtopic is scored on 5 quantitative dimensions:
- **`CLI` (Cognitive Load / Element Interactivity, `1–5`):** Novel interacting invariants held simultaneously (`<= 3` fits 1 lesson; `4` needs 2–3 lessons; `5` needs a full module).
- **`TC` (Threshold Concept Count, Meyer & Land 4-test score `>= 3/4`):** Transformative, irreversible, integrative, troublesome. Every Threshold Concept claims `>= 1` exclusive lesson slot, `>= 3` misconceptions, and skip-protection unless verified by diagnostic probe.
- **`MD` (Misconception Density & Distinct Failure Boundaries):** 1 lesson cleanly repairs `2–3` coupled misconceptions; `4+` across separate boundaries forces a split.
- **`PFO` (Prerequisite Fan-Out in KST DAG):** Downstream concepts gated (`PFO >= 4` is load-bearing and cannot be skimmed).
- **`KT` (Knowledge Type) & `RFA` (Requires Fluency Automation):** Fluency skills (`RFA = true`) attach **Part-Task Drills + extra FSRS seeds**, NEVER padded narrative lessons.

**Deterministic Allocation Rules:**
- **0 Lessons (`JIT_PROCEDURAL_CARD`):** Pure lookup/syntax (`KT = procedural_lookup`, `TC = 0`, `PFO <= 1`, `CLI <= 2`) -> rendered as an inline reference card inside the relevant lab (e.g., OpenAI vs. Anthropic tool-JSON syntax).
- **1 Micro-Lesson (`SINGLE_LESSON`):** Single conceptual shift (`CLI <= 3`, `1` failure boundary) — e.g., *BPE Subword Tokenization*, *Python Mutable Defaults*.
- **2–3 Lessons (`SUBTOPIC_CLUSTER`):** Multi-mechanism cluster (`CLI = 4`, `2–3` failure boundaries + synthesis lab) — e.g., *Semantic Chunking + Hybrid BM25/RRF + Retrieval Evals*.
- **4–5 Lessons (`DEDICATED_MODULE`):** Deep subsystem (`CLI = 5`, `4–5` boundaries) — e.g., *Evaluation Engineering*.
- **> 5 Lessons (`SPLIT_INTO_TWO_MODULES`):** Never exceed 5 lessons / 60 min per module — e.g., *Production Agents, Tool Loops, MCP & Adversarial Security* splits cleanly into two focused modules.

---

## 5. Beyond One Rigid Template: The 7 Multi-Archetype Lesson Shapes

A single rigid 5-beat script flattens very different kinds of human learning. Sweet Nectar keeps all Layer 0 laws inviolate (`<= 150w` prose, `<= 6` visual nodes, Ask-Before-Show before formal depth, blind transfer, deterministic runnable labs) while adapting lesson choreography to **7 specialized pedagogical archetypes**:

| Archetype | When to Use | Duration | Exact Internal Flow & Intent |
| :--- | :--- | :--- | :--- |
| **A. Whole-System Orientation** (`whole_system_orientation`) | Lesson 1.1 & new Pillar entry (Rule 0) | 8–12m | Anchor Story -> Interactive 4–6 Layer System Map -> Boundary Responsibility Ask -> Map & Coordinates Depth -> Lightweight Pipeline Wiring Lab -> Blind Layer Diagnosis |
| **B. Conceptual Change / Paradox** (`conceptual_change_paradox`) | Stubborn wrong intuition (Kapur Productive Failure) | 7–11m | Concrete Paradox -> Misconception Trap Prediction *(before visual!)* -> Contradiction Visual Reveal -> 3-Beat Misconception Autopsy -> Replacement Model Depth -> Deliberate Repair Lab -> Disguised Isomorph Transfer |
| **C. Deep Mechanism Derivation** (`mechanism_derivation`) | Core math/engine/protocol (3Blue1Brown × Ciechanowski) | 10–14m | Invention Necessity -> Tiny Concrete Toy Sandbox -> Scaling Breakdown Ask -> Color-Linked Symbol Derivation Visual -> Formal Derivation & Limits Depth -> Boundary Contrast -> Implement Core Kernel Lab -> Structural Perturbation Transfer |
| **D. Worked-to-Faded Engineering Lab** (`worked_to_faded_lab`) | High-interactivity construction patterns (4C/ID + Sweller) | 10–15m | Build Brief & 3–4 Subgoals -> Subgoal-Annotated Worked Example -> Execution Frame Trace -> Subgoal Ablation Prediction -> Idioms Depth -> Stage 1 Faded Completion Lab -> Stage 2 Break-and-Fix / Spec Lab -> Isomorphic Subgoal Transfer |
| **E. Production Postmortem** (`production_postmortem`) | Real outages, debugging & security craft (Klein) | 9–14m | Pager Alert Brief -> Curated Messy Evidence Dossier (`>=2` causal signals + `>=1` red herring) -> Differential Root-Cause Ask -> Fault-Propagation Timeline Visual -> Root Cause & Prevention Invariant Depth -> Hotfix + Regression Guard Lab -> Second Incident Triage |
| **F. Architecture Trade-Off Matrix** (`architecture_tradeoff_matrix`) | Multi-option strategic choice under shifting constraints | 9–13m | Competing Proposals Tension -> Initial Bet Prediction -> Interactive Constraint-Shifting Matrix (`>=2` distinct winners) -> Live Pareto Frontier Visual -> Decision Boundaries & Hybrids Depth -> Constraint Policy Lab -> Mid-Scenario Constraint-Flip Defense |
| **G. Synthesis Capstone & Interleaved Fluency** (`synthesis_capstone`) | Module milestone, course capstone, interleaved clinic | 14–20m | Unhinted Real-World Brief -> Interleaved Pattern Triage Ask -> Integrated System Sandbox -> 4-Point Practitioner Rubric -> Unassisted 5–8 Test Adversarial Build -> Post-Build Staff Debrief Depth -> Cold Multi-Scenario Transfer |

**Key Micro-Craft Upgrades:**
- **Diagnostic Distractors:** 3–4 options with ±25% length parity, zero silly jokes, every wrong choice mapped to a real misconception or planted red herring, with 3-beat feedback (*Acknowledge surface clue without sycophancy -> Concrete refutation -> Point into visual*).
- **Subtle Starter Bugs:** Starter code MUST compile cleanly, pass `>= 1` naive happy-path test, fail `2–4` conceptual edge cases, and require a surgical 1–8 line conceptual fix—never syntax typos or 40-line boilerplate.
- **Additive Schema `v1.1.0`:** Adds optional `lessonArchetype`, `blockIntent`, `scaffoldingStage`, and 3 new interactive blocks (`worked_example`, `tradeoff_matrix`, `postmortem_trace`) + 3 new visual archetypes (`system_layer_flow`, `incident_timeline_graph`, `tradeoff_frontier_plot`) with 100% backwards compatibility.

---

## 6. Automated 9-Agent Course Factory & Failure-Repair Router

Strict separation of concerns (no agent ever grades its own work):
1. **`research-miner`** -> builds `DomainResearchDossier.json`
2. **`research-auditor`** -> runs `gate:research` & 3-way blind-spot audit
3. **`curriculum-cartographer`** -> builds Rule 0 Map, KST DAG, `splitLedger`, `CurriculumManifest.json` (`gate:blueprint`)
4. **`pedagogy-architect`** -> designs `LessonSpec[].json` (archetype, ask-before-show traps, lab contract, transfer & FSRS seeds)
5. **`editorial-writer`** *(parallel)* -> writes `<= 140w/150w` publishable prose & 3 depth tiers with `claimAnchorIds[]`
6. **`visual-director`** *(parallel)* -> builds `<= 6`-node interactive visual specs (or emits a typed `NewArchetypeSpec` ticket)
7. **`lab-engineer`** *(parallel)* -> writes subtle buggy starters, clean references, adversarial tests, idiom checks & JIT procedural cards
8. **`gate-runner` (Zero LLM)** -> runs all deterministic `gate:course` checks + Chromium Playwright `gate:visual`
9. **`red-team-council`** -> 4 isolated adversarial critics scoring `>= 9.0 / 10` each

**Localized Repair & Circuit Breakers:** Failures route strictly to the responsible agent (e.g., `LAB_*` -> Agent 7 only; `PROSE_*` -> Agent 5 only). Capped at 3 deterministic retries and 3 critic loops with an **Oscillation Detector** (`A -> B -> A` triggers upstream escalation rather than silent corruption). Post-publish telemetry (`n >= 30`, drop-off `> 25%`, median hint `>= 3.0`, 30d retention `< 70%`) auto-queues a `CurriculumRefinementJob`.

### 6.1 Mandatory 4-Stage Review Gate Protocol (Zero Skipping)
No course JSON, visual component, or lab code may be authored until Gates 1 and 2 pass in writing:
1. **Gate 1 — Module Plan Review (`module-XX-plan.md`):** Lesson count driven strictly by Cognitive Load & Threshold Concepts (`3–5` lessons, never an arbitrary quota); every lesson expresses ONE atomic mental model (no compound `&` stapling two independent mechanisms); strict prerequisite DAG with zero inversions and zero duplication against adjacent modules; progressive scaffolding ladder (`faded -> debug_repair -> milestone`).
2. **Gate 2 — Lesson Plan Review:** Exactly ONE concrete opening phenomenon per lesson; explicit **Zero-Leak Vocabulary Audit** banning undefined jargon in opening prose, prediction options, and visual labels; **Spoiler Test** verifying opening prose never gives away the prediction answer; unified visual contract + lab alignment verifying 100% solvability from `foundational + applied` alone.
3. **Gate 3 — Prose & Visual Craft Review:** Multi-paragraph publishable-book prose (`100–145w` per block, zero theatrical hype, zero ALL-CAPS shouting, zero exclamation marks, zero anthropomorphism, zero double-cheerleading); genuine spatial SVG visuals with mathematically verified geometry, dynamic counts, and zero dimmed `opacity: 0.45` states.
4. **Gate 4 — Independent 4-Critic Beginner & Lab Reality Review:** Cold-start first-time learner walkthrough (`0` undefined terms), adversarial reference-code stress tests (overflow, ties, contiguous-history edge cases), and real Chromium visual/APCA verification—requiring **all 4 critics ≥ 9.0 / 10**.

---

## 7. Nandini — Personal Mentor Research, 12 End-User Use Cases & Architecture

### 7.1 Plain-English Reality Check: Today vs. Full Nandini
- **What runs today** ([packages/ai-engine/src/index.ts](file:///home/antigravity/effulgent-11/sweet-nectar/packages/ai-engine/src/index.ts)): A deterministic TypeScript planner (`planTutorTurn`) + template composer (`composeNandiniReply`) — think of it as an honest **railway switchboard with laminated index cards**. It needs zero API keys, runs in `< 1ms`, never hallucinates, and enforces Turn-1 anti-spoiler + 4-rung hints—but it cannot read arbitrary user code or hold open-ended dialogues yet.
- **What Nandini becomes** (grounded in **Vanacore, Baker, Closser & Roschelle `arXiv:2602.19303` [Feb 2026]**, **Wharton Bastani et al. *PNAS* 2025 [-17% AI crutch drop without guardrails]**, **Harvard Kestin et al. *Nature Scientific Reports* 2025 [>2x learning gains]**, **Google DeepMind LearnLM 2024–2025 Eedi RCT [0.1% factual error rate, +5.5 pp novel transfer]**, **Chi ICAP**, **Protégé Effect**, and **2026 Anti-Sycophancy research**):
  - **KEEP** from 30 years of Intelligent Tutoring Systems: Inner/Outer Loop separation, formal KST Knowledge Graph, Hint-Discounted BKT + Slip Detection, FSRS-6 decay, and Baker Wheel-Spinning / Gaming / Affect Detectors.
  - **CHANGE** via LLMs: Bespoke cross-domain analogies (always naming where the analogy breaks), open dialogic scaffolding over arbitrary user code/PDFs/repos, and flexible coaching roles.
  - **CENTER**: Causal error diagnosis (*why* a mental model failed), learner micro-agency, and a hard **Verification Gate** blocking spoilers, factual/math errors, and "charm-bot" flattery.

### 7.2 Complete Map of All 12 Real End-User Use Cases
1. **Stuck on a Failing Coding Lab:** Fast-paths obvious typos (`P(Slip) >= 0.8`), otherwise runs calibrated Rung 1–4 scaffolding while highlighting the exact failing heap/visual token.
2. **Confused by a Concept / Formula / Diagram:** Runs reverse Concreteness Fading (drives live diagram parameters to a 2-number concrete instance before re-introducing notation).
3. **"Just Give Me the Answer" (Anti-Crutch Safeguard):** Respectfully blocks Bastani's `-17%` crutch trap on Rungs 0–2 with a tiny 15-second entry step; if the adult learner insists twice, honors autonomy via Rung-4 show + mandatory unseen transfer check (`Fragile (Assisted)` mastery tag). In `quick_reference` goal mode, gives the direct verified answer cleanly.
4. **"Explain Using What I Already Know" (Analogy Transfer):** Maps 1-to-1 from `domainBackgrounds` (e.g., SQL -> Self-Attention) AND **mandates stating exactly where the analogy breaks**.
5. **"Quiz Me Blind" (Retrieval & Far Transfer):** Generates novel isomorphic scenarios + confidence check + semantic invariant grading + FSRS-6 interval update.
6. **"Let Me Teach It Back to You" (Protégé Effect / Teachable Agent):** Nandini plays a junior teammate holding a real misconception, maintains a visible 3-bullet "My Current Understanding" sketchpad exposing gaps, and refuses sycophantic "10/10!" praise.
7. **Curiosity Rabbit Hole:** Opens an inline **Curiosity Detour** card without burning hint rungs, answers in 4–5 crisp sentences, bridges back in 1 sentence, and lets the learner save it to their Knowledge Map.
8. **Timed Interview / Exam Pressure Simulation (Opt-In Only):** Realistic constraints, zero hints mid-session, probing hand-waved answers, followed by an out-of-character 4-axis Staff rubric debrief + FSRS-6 refresh queue.
9. **Bringing My Own Messy Code, PDF, or Repo:** Indexes user files with verified line/page `SourceCitation` anchors, links bugs directly to course concepts, and coaches without blind rewrites.
10. **Frustrated, Wheel-Spinning, or Overwhelmed:** Detects `>= 4` rapid failing runs or fatigue (`> 35–40m`), immediately halts Socratic interrogation, drops cognitive load to one 15-second micro-win, or offers a calm, guilt-free off-ramp.
11. **Socratic Debate / Architecture Defense:** Brief steelman + sharp quantitative pressure test; refuses to fold against hand-waving (anti-sycophancy gate active); concedes only on genuine engineering trade-offs.
12. **Session Planning & Metacognitive Calibration:** Exposes Illusion of Competence (cold-verified vs. hint-assisted vs. fading FSRS nodes) and builds a bounded 25–45 min focus arc.

### 7.3 Single-Turn Inner Loop Pipeline (`< 1.5s` TTFT)
1. **Live Telemetry Capture** (`TurnTelemetrySnapshot`: code diff, stderr, live visual parameter JSON, cadence/fail-streak aggregates, optional user artifacts).
2. **Deterministic Learner State Estimator (`< 80ms`):** Hint-Discounted BKT, Contextual Slip vs. Misconception Classifier, Baker Wheel-Spinning & Gaming Detectors, Confidence Calibration, 12-Mode Intent Router.
3. **Deterministic Pedagogical Move Planner (`planTutorTurnV2`, `< 5ms`):** Pure TypeScript locks `mode`, `nextHintRung`, `allowFullSolution`, `maxWords`, `sycophancyGuardLevel`, `mustStateAnalogyBreakdown`, and `allowedUiActions` *before* the LLM runs.
4. **Grounded Context Assembly (`< 40ms`, ~2.5k–4.5k tokens):** Sealed Reference Vault + Active ConceptNode & 1-hop prereqs + Top-5 Episodic Memory facts + Verified Citation Chunks.
5. **Constrained LLM Generation (with Offline Deterministic Fallback):** Emits hidden `privateDiagnosis` + visible publishable reply + UI actions + citations.
6. **Post-Generation Verification Gate (`< 250ms`):** (a) Anti-Spoiler n-gram/AST code-leak blocker, (b) Constitutional Editorial & word-ceiling linter, (c) Anti-Sycophancy Critic checking `privateDiagnosis` vs. reply tone, (d) Sandboxed Math/Code Dry-Run & exact Citation Integrity verifier (1 bounded rewrite on failure).
7. **Memory Graph Writeback:** Updates Hint-Discounted BKT, 5 Competence Tiers (`Unseen -> Fragile (Assisted) -> Functional (Cold) -> Transferred -> Durable`), Misconception Lifecycle, FSRS-6 queue, and Episodic Analogy Log.

---

## 8. The 6-Dimension Adaptability Engine

1. **Cold-Start Diagnostic Placement (`< 90s`):** 15s profile priors + 3–5 KST Information-Gain hinge probes pinpointing the exact Outer Fringe (`+3–5%` Flow frontier); likely-known nodes remain 1-click accessible (zero lockouts).
2. **Dynamic Per-Concept Depth (`Foundational <-> Applied <-> Systems`):** Adapts per skill cluster, offering calm 1-click depth shifts upward when cruising or downward under overload.
3. **Hint-Discounted BKT + Slip Detection + Prerequisite Blame Attribution:** Distinguishes guesses (MC `pGuess 0.25–0.33`) from cold code (`pGuess 0.03`), discounts Rung 3–4 solves to `Fragile (Assisted)`, spares mastery from trivial typos, and blames upstream prereqs accurately.
4. **Full FSRS-6 Spaced Recall With Fresh Isomorphic Variants:** Power-law forgetting curve + same-day stability + goal-tuned retention target ($R^* = 0.90$ default, `0.95` exam/interview sprint, `0.85` hobby) + fresh surface-varied scenarios (never static flashcards).
5. **5-Goal Instant Re-Routing (Zero Progress Loss):** Instantly shifts DAG priorities, mastery threshold, lab mix, Nandini posture, and FSRS retention across `deep_mastery`, `career_build`, `interview_or_exam_sprint`, `quick_reference`, and `curiosity_hobby`.
6. **Affective & Cognitive Load Flow Pacing:** 4 non-intrusive actuators—Dynamic Faded Sub-Step, 60-second Inline Prereq Micro-Bridge, Prose Density Throttle (`130w -> 75w`), and Humane 25–45 min Biological Off-Ramps.
