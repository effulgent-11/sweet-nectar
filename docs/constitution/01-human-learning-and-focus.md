# Constitution 01 — Layer 0: The Fundamental Human Learning & Focus Contract

> **Status:** Ready for Freeze (`v0.1-constitution`)
> **Enforcement:** Every rule marked `[CI-GATE]` is enforced automatically by `packages/quality-gates`. Every rule marked `[CRITIC-GATE]` is graded by the Red-Team Human Learning Critic (minimum `9.0/10`).

---

## Pillar 1 — Cognitive Architecture & Working Memory Economics
- **LAW-1.1 `[CI-GATE]` One Core Mental Model Per Lesson:** A micro-lesson teaches exactly one primary mental model or invariant (`maxCoreModels = 1`). Split multi-concept topics into linked prerequisite nodes.
- **LAW-1.2 `[CI-GATE]` Prose Chunk Ceiling:** Never place more than **150 words** of uninterrupted prose without a visual representation, interactive checkpoint, worked trace, or code block.
- **LAW-1.3 `[CI-GATE]` Visual Density Ceiling:** Static diagrams and animation steps may display at most **6 active nodes** simultaneously; complex architectures must use progressive reveal.
- **LAW-1.4 `[CRITIC-GATE]` Spatial Contiguity (Mayer):** Labels and callouts sit directly on or immediately adjacent to the visual element they describe—never detached into numbered footnotes below a graphic.
- **LAW-1.5 `[CI-GATE]` Cognitive Accessibility:** Body text ≥ `16px`, UI/SVG labels ≥ `12px`, reading measure `55–72ch`, APCA `Lc ≥ 75` body contrast, zero color-only state encoding (always pair color with text/icon/pattern).

## Pillar 2 — Attention, Deep Focus & Generative Flow Mechanics
- **LAW-2.1 `[CRITIC-GATE]` Attention Ramp-In (Clearing Residue):** Every lesson opens cleanly with a single concrete situation or observable visual phenomenon that clears outside cognitive residue within 30–60 seconds.
- **LAW-2.2 `[CRITIC-GATE]` Biological Session Arcs:** Micro-lessons fit clean 6–12 minute focus arcs; modules structure cleanly into 25–45 minute deep sessions with explicit stopping off-ramps and quiet consolidation moments.
- **LAW-2.3 `[CI-GATE]` Zero-Leakage Flow Boundaries:** Interactive controls must respond in `< 100ms`; browser-native sandbox checks execute locally in `< 1s`; unfamiliar prerequisite terms resolve via inline preview cards without forcing external browser tabs.
- **LAW-2.4 `[CRITIC-GATE]` Generative Flow Over Fake Smoothness:** Never optimize for mindless clicking. Maintain Csikszentmihalyi's optimal challenge band (`+3–5%` above current mastery) paired with desirable difficulty and immediate unambiguous feedback.
- **LAW-2.5 `[CI-GATE]` Zero Distraction & Zero Gatekeeping:** No dimmed/locked reading sections blocking scroll, no pulsing notification badges, no countdown timers outside explicit timed interview/exam drills.

## Pillar 3 — Mental Models, Conceptual Change & Error-Driven Understanding
- **LAW-3.1 `[CI-GATE]` Misconception-Targeted Design:** Every concept node MUST explicitly declare at least **2 canonical learner misconceptions** in its Course DSL metadata.
- **LAW-3.2 `[CI-GATE]` Ask Before Show:** Every lesson MUST include an active prediction or diagnosis checkpoint *before* presenting the formal explanation so cognitive conflict surfaces broken intuition.
- **LAW-3.3 `[CRITIC-GATE]` Deliberate Erring & Repair:** Every module MUST include at least one exercise where the learner diagnoses, causes, or repairs a broken concrete artifact (broken code, failing retrieval, bottlenecked architecture, broken crawl config) rather than purely errorless copy-along steps.
- **LAW-3.4 `[CRITIC-GATE]` Concreteness Fading:** Always introduce concepts in the order: `Concrete Grounded Instance → Interactive Visual Model → Formal Code/Math Abstraction`.

## Pillar 4 — Intrinsic Motivation (SDT), Epistemic Curiosity & Psychological Safety
- **LAW-4.1 `[CRITIC-GATE]` Autonomy:** Learners control depth (`foundational | applied | systems`), pace, and tangent Curiosity Detours with 1-click return; no forced linear lockouts when browsing reference material.
- **LAW-4.2 `[CRITIC-GATE]` Competence:** Progress reflects verified real capability (concepts mastered, bugs diagnosed, systems built)—never fake XP inflation.
- **LAW-4.3 `[CRITIC-GATE]` Relatedness:** Support sharing living interactive books/artifacts, respectful non-condescending tutor tone, and exposure to real practitioner trade-off reasoning.
- **LAW-4.4 `[CI-GATE]` Zero Shame / Zero Punitive Gamification:** Prediction mistakes are treated as diagnostic signals, never penalized; no guilt-tripping broken-streak mechanics.

## Pillar 5 — Memory Consolidation, Transfer & Metacognitive Calibration
- **LAW-5.1 `[CI-GATE]` Mandatory Transfer Check:** Every lesson MUST close with a blind transfer or explain-it-back (Feynman) check that tests structural understanding without copying earlier wording.
- **LAW-5.2 `[CRITIC-GATE]` Multi-Context Contrast:** Teach invariants across at least two contrasting surface contexts (including where the technique *fails*) to unlock far transfer.
- **LAW-5.3 `[CI-GATE]` Spaced Retention Seed:** Every concept node MUST define at least **2 concept-varied FSRS-6 review prompts** (fresh scenarios testing the same invariant, never static identical flashcards).
