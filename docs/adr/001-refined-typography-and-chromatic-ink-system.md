# ADR-001: Refined Editorial Typography & Organic Chromatic Ink System

- **Status:** Approved (Founder Visual Direction Review)
- **Date:** 2026-12-10
- **Amends:** `packages/design-tokens` (`v0.2-contracts-and-gates`)

## Context
Live visual review of Phase 2 identified that heavy `Newsreader` 600-weight headings felt clunky, generic `#1D4ED8` bright cobalt pill buttons read like a standard SaaS template rather than bespoke reading-first craft, and internal engineering jargon (`BKT`, `FSRS-6`, `Open Course DSL`, `Knowledge Constellation`) leaked into the learner UI.

## Decision
1. **Refined Typography:** Adopt `Instrument Serif` (weight `400`, sculptural editorial poise) for primary display headings paired with `Plus Jakarta Sans` (`400`/`500` weight discipline) for reading prose & UI controls, and `JetBrains Mono` (`tabular-nums`) for code and metrics.
2. **Organic Chromatic Inks & Accents:** Replace generic `#1D4ED8` cobalt with refined gallery-grade nature accents (*Deep Nordic Petrol `#0F5C78`*, *Deep Viridian `#166353`*, *Archival Indigo `#264985`*, *Muted Iris `#45378C`*, *Glacial Mist `#7DC4E8`*) paired with deep chromatic reading inks (`#0E2A47` / `#1E3A54`, `#102B22` / `#203F35`, etc.) maintaining 100% WCAG 2.2 AA (`≥4.5:1`) and APCA (`Lc ≥ 75` prose, `Lc ≥ 60` metadata) proof.
3. **Human Language in UI:** Keep BKT, FSRS-6, DAG, and Course DSL strictly inside architecture & code; present learners with clean human language (`Library`, `Study`, `Map`, `Quick Recall`, `Understanding`, `Nandini`).
4. **Brand Mark:** Replace the temporary repository name ("Sweet Nectar") in UI with a clean precision geometric aperture emblem and subtle working mark (`Forma`, configurable via one constant).
