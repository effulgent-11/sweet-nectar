# 02 — Pedagogical, Editorial & Interactive Architecture Specification

> **Purpose:** This specification defines the exact instructional, editorial, visual, interactive, and AI-tutoring standards enforced across the platform—governing both flagship courses (AI Engineering, System Design, DSA, SEO) and any course compiled from user materials (topics, PDFs, URLs, or GitHub repositories).

---

## 1. Anatomy of Every Micro-Lesson (The 5-Beat Rhythm)

A micro-lesson teaches **one clear mental model** in **6–10 minutes**. Never dump a 2,000-word lecture. Every lesson follows 5 crisp beats:

```mermaid
flowchart LR
    B1["Beat 1: HOOK & ASK (Real tension + 15s prediction)"] --> B2["Beat 2: SHOW VISUALLY (Interactive diagram / animation)"]
    B2 --> B3["Beat 3: REFERENCE LAYER (Adaptive depth explanation)"]
    B3 --> B4["Beat 4: TRY HANDS-ON (Debug / simulate / build)"]
    B4 --> B5["Beat 5: SYNTHESIZE (2-sentence Feynman check + Curiosity bridge)"]
```

| Beat | Time Budget | Goal | Hard Rule |
| :--- | :--- | :--- | :--- |
| **1. Hook & Ask** | 30–60 sec | Spark an information gap with a concrete problem, paradox, or broken system; ask the learner to predict what happens *before* explaining. | Never start a lesson with a dictionary definition. |
| **2. Show Visually** | 1–2 min | Reveal the mechanism visually with a manipulable diagram, slider, or step-through animation. | Learner must be able to *touch/step* it, not just stare at a static image. |
| **3. Reference Layer** | 2–3 min | Give a clean, timeless, reference-grade explanation with an inline depth switcher (`Intuitive` · `Standard` · `Deep`). | Max 120–150 words per chunk; zero filler phrases. |
| **4. Try Hands-On** | 2–4 min | Let the learner apply the model immediately—debug a broken pipeline, wire an architecture, run code against edge cases, or optimize a real scenario. | Feedback must fire in <100ms and diagnose *why* an attempt failed. |
| **5. Synthesize & Spark** | 1 min | Short "explain it back" check (Feynman check) to confirm transfer + 1–2 optional Curiosity Detour links to connected concepts. | Schedule concept automatically in the FSRS-6 memory engine. |

---

## 2. How Things Are Written (The 6-Level Depth Ladder & Voice Rules)

Great technical writing reads like a brilliant mentor sketching at a whiteboard—**clear, concrete, honest about trade-offs, and completely free of textbook stiffness or LLM fluff**.

### 2.1 The 6-Level Progressive Depth Ladder
Every major concept is authored across clean layers (surfaced automatically based on the Learner Profile, and always switchable inline):

| Layer | Name | What Goes Here | Example (*RAG Chunking*) |
| :--- | :--- | :--- | :--- |
| **L0** | **Hook & Tension** | A surprising failure, paradox, or real-world constraint | *"The refund policy was right inside the PDF—yet the AI bot lied to the customer. Why?"* |
| **L1** | **Intuitive Mental Model** | Everyday analogy + core invariant before naming jargon | *"Cutting a book strictly every 50 words slices sentences in half—leaving 'NOT' on one page and 'eligible' on the next."* |
| **L2** | **Concrete Walkthrough** | One tiny, real-numbers example traced step by step | Showing exact 80-character slices of a 3-sentence policy and their similarity scores |
| **L3** | **Formal Mechanism / Code** | Exact terminology, clean code, or math with subgoal labels | Sentence-aware recursive splitter + Hybrid BM25/Vector + Reciprocal Rank Fusion |
| **L4** | **Trade-Offs & Failure Modes** | Where it breaks, cost/latency/accuracy trade-offs, anti-patterns | Chunks too small → lost context; chunks too large → diluted embeddings & noisy retrieval |
| **L5** | **Frontier & Deep Dive** | Collapsible research notes, production war stories, papers | Late chunking, contextual retrieval, ColBERT multi-vector scoring |

### 2.2 Strict Writing Quality Rules (The Anti-Slop Checklist)
- **Concrete before abstract:** Always show the specific example first, extract the rule second, name the formal term third.
- **Teach by contrast:** Pair what a technique *solves* with a concrete case where it *fails*.
- **Banned LLM clichés:** Never open with *"In today's fast-paced world..."*, *"Understanding X is crucial..."*, *"Let's dive in!"*, or *"It is important to note that..."*. Start with an active claim, concrete number, or question.
- **Scannable precision:** Bold key invariants sparingly, keep paragraphs to 2–4 lines, and use tables whenever comparing ≥3 trade-offs.

---

## 3. When & How to Show Diagrams & Animations (Visual Craft Rules)

Visuals exist to **compress complexity and make invisible mechanics touchable**—never as decoration.

### 3.1 Modality Decision Matrix
| What You Are Explaining | Required Visual / Format | Why |
| :--- | :--- | :--- |
| **Nuance, judgment, or principle** | Concise prose + callout | Words are fastest; a forced diagram adds noise. |
| **Architecture, hierarchy, or data flow** | **Interactive Annotated Diagram** (progressive reveal) | Spatial layout shows relationships at one glance. |
| **Algorithms, state changes, or request traces** | **Step-by-Step Animated Visualizer** (play / pause / scrub) | Static frames hide how state evolves over time. |
| **Parameter trade-offs (size, latency, threshold)** | **Live Slider Simulation** (real-time graph/output) | Direct manipulation builds deep intuition in seconds. |
| **Comparing 2–4 approaches** | **Structured Trade-Off Matrix** | Side-by-side scanning prevents split attention. |
| **Code execution or pipeline debugging** | **Annotated Worked Code Trace** (line-linked highlights) | Keeps explanation right next to the exact code line. |

### 3.2 Non-Negotiable Visual Craft Standards
1. **Spatial Contiguity (Mayer):** Labels live *directly on or beside* diagram nodes/arrows—never force the eye to hunt through a numbered legend below the graphic.
2. **Progressive Reveal:** Never dump 15 boxes at once. Highlight the 1–2 active nodes/paths per step.
3. **Consistent Semantic Color Grammar** (works in both light & dark themes):
   - *Primary / Active Focus* → Accent tone
   - *Healthy / Grounded / Verified* → Success green
   - *Caution / Boundary / Tension* → Warning amber
   - *Broken / Bottleneck / Hallucination* → Error coral/red
   - *Context / Background* → Muted neutral
4. **60fps Parametric Motion:** Smooth spring/ease transitions on state changes—never abrupt jumps and never raw blurry AI-generated images.

---

## 4. Interactivity & Hands-On Projects

### 4.1 The 8 Universal Interactive Primitives (Work for ANY Subject)
1. **Prediction Checkpoint** (*Ask before Show*): Commit to a guess before seeing the mechanism.
2. **Misconception-Mapped Choice:** Every wrong choice maps to a *specific mental-model bug* and explains why it's tempting yet wrong.
3. **Parsons Logic Builder:** Arrange scrambled code/architecture/process steps (with distractors) without syntax friction.
4. **Execution / Flow Tracer:** Step through a system and predict the state at step *k*.
5. **Spot-the-Failure Mission:** Click the broken line, architecture bottleneck, bad chunk, or rogue `noindex` tag.
6. **Live Parameter Simulator:** Drag sliders/toggles to hit a target metric (e.g., 100% eval accuracy, <50ms p99 latency).
7. **Visual Wiring / Classification Canvas:** Connect components or sort trade-offs into buckets.
8. **Feynman Check (Explain-It-Back):** 2–3 sentence explanation verified against core conceptual invariants.

### 4.2 The 5-Rung Project Scaffolding Ladder (No "Blank-Page Cliff")
Projects across all courses follow a smooth autonomy ramp:
1. **Worked Example** — Complete annotated solution showing *why* each decision was made.
2. **Faded Example** — 70% built; learner fills in the 2–3 critical logic/design decisions.
3. **Constrained Mini-Lab (15–30 min)** — Focused "Break It & Fix It" mission with instant automated checks.
4. **Milestone Project (1–2 hrs)** — Combines a module's concepts under realistic constraints + clear engineering rubric.
5. **Open Capstone** — Real-world brief → Plan review with Tutor → Build → Adversarial edge-case testing & rubric critique → Shareable portfolio artifact.

---

## 5. The Socratic AI Tutor Playbook

The AI Tutor is **not** a generic chatbot—it is a context-aware mentor that sees the **exact beat, widget state, slider values, failed test cases, and learner profile**.

### 5.1 The 4-Rung Calibrated Hint Ladder
When a learner is stuck, the tutor climbs at most 4 rungs—**never dumping the full answer on turn 1, and never trapping the learner in an endless frustrating question loop**:
- **Rung 1 — Conceptual Nudge:** Point attention to the *symptom* (*"Look at Query #3—why did pure vector search miss `ERR_409`?"*).
- **Rung 2 — Narrow Scope:** Isolate the single variable or line causing trouble.
- **Rung 3 — Worked Analogy / Partial Step:** Demonstrate a parallel mini-example or reveal half the step.
- **Rung 4 — Clear Show + Fresh Try:** Show the exact fix cleanly, explain *why*, then immediately offer a quick variant so the learner proves they've got it.

### 5.2 Hard Pedagogical Guardrails
- **Anti-Sycophancy:** Never praise incorrect reasoning to be polite; gently test it against a concrete counter-example.
- **Concise Turns:** Default to 2–4 crisp sentences per turn unless the learner asks for a deep dive.
- **Curiosity Detours:** If the learner asks a tangent (*"Wait, how does BM25 actually score word rarity?"*), answer it cleanly in an expandable inline detour card and preserve a 1-click return to the active beat.

---

## 6. The 10-Point Quality Gate (For Both Flagship & AI-Generated Courses)

Before *any* lesson publishes (whether crafted by us or compiled by our Agentic Swarm from a user's materials), it must pass all 10 checks:
1. Opens with concrete tension or curiosity hook—not a definition.
2. Includes at least one **Ask-Before-Show** prediction.
3. Contains at least one **touchable visual, animation, or simulator** for dynamic concepts.
4. Zero prose chunks >150 words without a visual or interactive break.
5. Every explanation supports `Intuitive` · `Standard` · `Deep` layers cleanly.
6. Diagrams satisfy spatial contiguity (labels directly on elements, ≤6 active nodes per step).
7. Every hands-on exercise runs deterministically with zero broken tests or schemas.
8. Every wrong answer in checks maps to a helpful misconception explanation.
9. Grounded with source citations whenever generated from user materials (PDF/URL/repo).
10. Ends with a transfer check (Feynman or variant problem) wired into the FSRS-6 memory schedule.
