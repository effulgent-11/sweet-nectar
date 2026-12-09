# ADR-000: Baseline Freeze & Change-Control Protocol

- **Status:** Active
- **Date:** 2026-12-09
- **Deciders:** Founder & Principal Architecture

## Context
AI-assisted software and curriculum projects naturally drift over time as context windows reset, new contributors join, or quick shortcuts bypass standards. To build a lasting company where quality is enforced automatically rather than through repeated founder reminders, core layers must be frozen into Git and governed by executable gates.

## Decision
1. **Frozen Baseline Tags:** Major architectural milestones are locked via annotated Git tags:
   - `v0.1-constitution` — Layer 0 Human Learning & Focus, Layer 1 Pedagogy/Truth, Golden Taste Anchors, `AGENTS.md`
   - `v0.2-contracts-and-gates` — Approved Visual Comps, APCA Design Tokens, Typed Course DSL v1, Automated Quality Machine
   - `v0.3-golden-proof` — Core Learning OS Runtime + Bespoke Visual Engine + WASM Sandbox + 1 Landmark AI Engineering Module
   - `v1.0-platform` — All 4 Flagship Courses + User Material Ingestion Studio + Validated Learning Outcomes
2. **ADR Requirement for Frozen Changes:** Once tagged, no rule in `docs/constitution/`, token in `packages/design-tokens/`, or breaking field in `packages/schema/` may be weakened or altered without a new numbered ADR (`docs/adr/NNN-*.md`) documenting rationale, trade-offs, and explicit founder approval.
3. **CI Gate Supremacy:** Deterministic gates (`pnpm test`, `pnpm gate:course`, `pnpm typecheck`, and Playwright APCA visual audits) are mandatory merge checks.
4. **Exhibition Packages:** Every milestone and compiled course module commits a verifiable scorecard in `exhibits/` alongside live rendered proof.

## Consequences
- Zero reliance on chat memory or repeated verbal reminders.
- Higher upfront discipline in Phase 0–1 pays off with 5–10× faster, self-policing parallel execution in Phase 2–3.
