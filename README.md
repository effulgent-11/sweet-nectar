# Sweet Nectar — AI-Native Interactive Learning OS

An AI-native learning platform where anyone can turn a topic or their own materials into an interactive learning experience—and shareable living book—that teaches like a great tutor by asking, showing visually, and letting you try.

## Quick Verification (Self-Governing Quality Gates)
```bash
pnpm install
pnpm gate:all   # Strict TypeScript + Dual APCA/WCAG Contrast Proof + BKT/FSRS Kernel + Tutor Guardrails + Live Course Execution Linter
```

## Architecture
- [`AGENTS.md`](./AGENTS.md) — Permanent rules auto-loaded by every AI agent
- [`docs/constitution/`](./docs/constitution/) — Frozen Layer 0 (Human Learning & Focus) & Layer 1 (Pedagogy, Editorial & Truth) laws
- [`docs/benchmarks/golden-taste-anchors.md`](./docs/benchmarks/golden-taste-anchors.md) — Concrete 10/10 vs. 2/10 Pass/Fail calibration references
- [`docs/adr/`](./docs/adr/) — Architecture Decision Records & Freeze Protocol
- `packages/design-tokens` — APCA + WCAG 2.2 AA verified 5-Theme Nature + Subtle Frosted Daylight Glass tokens
- `packages/schema` — Open Course & Interactive Book DSL v1 (TypeScript + Zod) supporting AI Engineering, System Design, DSA, SEO, and Programming Languages
- `packages/kernel` — Shared Learning OS Brain (BKT Mastery, FSRS-6 Memory Scheduler, Multi-Path DAG Router)
- `packages/ai-engine` — **Nandini** Personal Tutor State Machine (4-rung Hint Ladder, Anti-Spoiler, Curiosity Detours, Contrastive Transfer)
- `packages/quality-gates` — Executable `course-lint` CLI, live Python/JS/TS/SQL/HTML assertion runner, and 4-Critic Red-Team Rubrics
- `packages/course-engine` — Writes and verifies book chapters (`sweet-nectar/chapter@1`): sources, curriculum gate, just-in-time writer, independent verification, hard cost caps (see `docs/course-engine.md`, ADR-003)
- `packages/widget-math` — The maths behind chapter figures, shared by the player and the verifier
- `packages/sandbox` — Browser Python (Pyodide in a Web Worker) and locked-down Node runners for verification; no code runs on the web server
