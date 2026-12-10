# 01 — Product Specification: The Learning OS Platform

> **North Star:** A calm, deeply interactive learning space where anyone can turn a topic—or their own materials—into a living interactive course and shareable Interactive Book that teaches like a great tutor (by asking, showing visually, and letting you try), sustains **generative flow**, makes understanding stick, and grows curiosity.

---

## 1. The Core Problem We Are Solving (First Principles)

Today, deeply learning a hard subject forces a human to shatter attention across **five disconnected tools**:
1. A textbook, blog, or video (**passive** — creates the illusion of understanding).
2. A generic chat tab (**noisy** — dumps walls of text, spoils answers, forgets what you already know).
3. A static diagram or explainer (**untouchable** — you cannot manipulate parameters, break invariants, or test *"what if?"*).
4. A separate coding environment or setup guide (**high friction** — environment setup breaks concentration).
5. A standalone flashcard app (**disconnected** — tests rote recall separated from living mental models).

Every tab switch leaves attention residue. Every wall of text kills curiosity. Every mismatch in difficulty kicks the learner out of generative flow.

**Our answer:** Unify reading, interactive visual models, hands-on practice labs, spaced memory, and personal tutoring (**Nandini**) inside **one serene, zero-friction Learning Space**.

---

## 2. The 6 Co-Equal Pillars of a Great Learning Experience

Flow state alone is not enough—a video game produces flow without producing understanding. A serious learning platform balances **six equal pillars**, rooted in Layer 0 human learning laws ([`docs/constitution/01-human-learning-and-focus.md`](./constitution/01-human-learning-and-focus.md)):

| Pillar | What It Guarantees |
| :--- | :--- |
| **1. Human Learning & Outcomes** | Understanding actually *sticks* and transfers to unseen work (Ask-Before-Show misconception repair, BKT mastery verification, FSRS-6 concept-varied memory refresh). |
| **2. Publishable-Work Material Quality** | Every lesson reads like a landmark published work—accurate, timeless, lucid, and clean enough to revisit as a trusted Interactive Book. |
| **3. Progressive Depth Without Jargon Walls** | Clean `Foundational` · `Applied` · `Systems` depth layers; concrete models earn every abstraction before formal notation appears. |
| **4. Studio-Grade Interactive Visuals** | Crisp, 60fps spatial instruments and execution tracers that make invisible systems (vectors, hash rings, stack frames, crawl graphs) obvious at a glance. |
| **5. Authentic Hands-On Practice & Projects** | Learners manipulate live models, trace execution, repair real bugs in browser-native labs (`< 1s`), and build scaffolded projects. |
| **6. Deep Focus & Generative Flow** | Challenge tracks ~3–5% above current mastery, feedback fires in `< 100ms`, zero tab-switching, zero popup clutter, and fearless curiosity. |

---

## 3. Three Clean Spaces (No Artificial "Modes")

A learner does not sit down thinking *"Let me switch to Mode 2."* They arrive with a natural goal: *"Master AI Engineering,"* *"Learn Python from first principles,"* *"Understand this GitHub repository,"* or *"Sharpen System Design before my interview."*

The entire product lives inside **three calm, connected spaces**:

```mermaid
flowchart LR
    H["1. HOME (Your Calm Library & Universal Input)"] --> C["2. THE LIVING CANVAS (Course + Shareable Book + Lab)"]
    C --> M["3. KNOWLEDGE CONSTELLATION (Lifelong Mastery & Memory)"]
    M --> H
```

### Space 1 — Home (Your Calm Library)
- **Continue Where You Left Off:** One clear card restoring your exact mental stack with zero attention friction.
- **3-Minute Memory Warm-Up:** Appears only when previously learned concepts approach forgetting—fresh, concept-varied micro-challenges scheduled by FSRS-6.
- **Start From Anything (Universal Input Bar):**
  - Open a **curated flagship path** (**AI Engineering**, **System Design**, **DSA**, **SEO**, and **Programming Languages** starting with **Python**), **OR**
  - Enter any topic (*"Teach me Python closures and generators"* or *"How does transformer KV caching work?"*), **OR**
  - Drop in your own materials (**PDFs, web URLs, Markdown notes, YouTube transcripts, or a GitHub repository**).
  - *Maker = Learner Symmetry:* Flagship courses and user-compiled courses run inside the **exact same Open Course DSL and Living Canvas**.

### Space 2 — The Living Canvas (Reading, Visualization, Practice & Nandini Unified)
- **Immediately Readable, Never Artificially Gated:** Every lesson reads cleanly top-to-bottom like a published interactive book—no dimmed/locked cards blocking scroll, no artificial mode switches.
- **Inline Interactive Instruments & Live Practice Labs:** Vector explorers, execution-frame tracers, architecture simulators, and browser-native Python/JS/SQL/HTML labs sit directly inline beside the prose where the concept demands them.
- **Inline Explanation Depth (`Foundational` · `Applied` · `Systems`):** Readers move cleanly between clear mental models, production code/mechanics, and formal math/complexity/failure budgets without losing their place.
- **Nandini (Personal Tutor) & Inline Curiosity Detours:** Open **Nandini** anytime or highlight a passage. Nandini sees your exact diagram state, stack step, or failing test case, guides via a calibrated 4-rung Socratic ladder without spoiling on Turn 1, and answers side questions in inline Curiosity Detours with 1-click return.
- **One-Click Shareable Interactive Book:** Any course or personal study guide publishes cleanly as a permanent, shareable interactive reference.

### Space 3 — Knowledge Constellation (Your Lifelong Brain)
- Visualizes every concept across subjects as **Mastered**, **In Progress**, **Due for Refresh**, or **Up Next**.
- Illuminates **Cross-Domain Bridges** (e.g., *Python mutability & hashing* connecting to *DSA Hash Maps* and *System Design Consistent Hashing*).
- Lets learners change their active **Goal Path** anytime (*Deep Mastery*, *Career Build*, *Interview/Exam Sprint*, *Quick Reference*)—automatically re-prioritizing the DAG without losing progress.

---

## 4. Adaptive Learner Profile (Synced 1:1 with `packages/schema`)

Before a great human mentor begins teaching, they notice three things: what you already know, why you are learning right now, and how fast you want to move. Without that adaptation, static courses lose beginners in unexplained assumptions and bore experienced engineers with basics they mastered years ago.

The same rigorous core curriculum adapts its framing, starting depth, and contrastive examples via `LearnerProfileSchema` ([`packages/schema/src/index.ts`](../packages/schema/src/index.ts)):

| Schema Field | Canonical Options | How It Adapts the Experience |
| :--- | :--- | :--- |
| **`stage`** | `high_school` · `undergrad` · `postgrad` · `professional` · `self_learner` *(extensible: `young_learner`)* | Sets baseline framing, prerequisite assumptions, and scaffolding density. |
| **`activeGoal`** | `deep_mastery` · `career_build` · `interview_or_exam_sprint` · `quick_reference` · `curiosity_hobby` | Routes through the Knowledge Graph DAG (e.g., Interview Sprint prioritizes failure modes & trade-offs; Career Build emphasizes production labs). |
| **`defaultDepth`** | `foundational` · `applied` · `systems` | Sets the starting depth tier on every concept (always overridable inline per block). |
| **`tutorCadence`** | `socratic_guide` · `direct_coach` | Controls whether **Nandini** starts at Rung 1 (gentle conceptual nudge) or moves directly to Rung 2 (narrow scope) before revealing worked analogies. |
| **`domainBackgrounds`** | Familiar domains/languages (e.g., `javascript`, `java`, `python`, `finance`, `music`) | Enables **contrastive transfer**—e.g., when an engineer who knows JavaScript learns Python, Nandini and explanations contrast exact mental-model differences (`object binding`, `mutable defaults`, `generators`) rather than teaching variables from scratch. |
| **`masteryState`** | Per-concept `{ pMastery (BKT), stabilityDays, difficulty, retrievability, dueAtIso (FSRS-6), observedMisconceptions[] }` | Skips already-mastered prerequisites, targets specific misconceptions, and schedules concept-varied spaced reviews. |

---

## 5. Modular Platform Architecture (1 Shared Kernel + Pluggable Domain Studios)

- **1 Shared Learning OS Kernel (`packages/kernel`, `packages/schema`, `packages/visuals`, `packages/sandbox`, `packages/ai-engine`):** Learner Profile, Knowledge Graph DAG, BKT + FSRS-6 Memory Engine, Ask-Before-Show Runtime, 60fps Visual Instruments, Browser-Native Practice Labs, **Nandini**, Material Ingestion, and Shareable Book Renderer.
- **Pluggable Domain Studios:**
  - **Horizon 1 (Build Now — *Technical & Engineering Studio*):** Powers **AI Engineering**, **System Design**, **DSA**, **SEO**, and **Programming & Technical Languages** (starting with **Python**, extensible cleanly to TypeScript, SQL, Rust, Go)—plus any user-provided topic, PDF, URL, YouTube transcript, or GitHub repository.
  - **Horizon 2–3 (Plug In Cleanly Post-v1.0):** *Interview/Exam Arena*, *Human Language Fluency Studio (Voice + Audio)*, *Arts & Music Studio*, *Embodied Hobbies*, and a kid-safe *Young Explorer Shell*.

---

## 6. Execution Governance & Active Blueprints

Product execution is governed by our frozen phased plan and live tracker:
- **Master Architecture (5 Layers · 18 Aspects):** [`docs/00-master-aspects-and-execution-plan.md`](./00-master-aspects-and-execution-plan.md)
- **Phased Co-Evolutionary Plan & Course Factory:** [`docs/00-execution-plan-and-governance.md`](./00-execution-plan-and-governance.md)
- **Phase 2 Technical Architecture & Golden Module Blueprint:** [`docs/04-phase2-architecture-and-golden-module.md`](./04-phase2-architecture-and-golden-module.md)
- **Live Build Status:** [`docs/PROGRESS.md`](./PROGRESS.md)
