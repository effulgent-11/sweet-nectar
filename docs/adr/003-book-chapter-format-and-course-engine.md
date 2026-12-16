# ADR-003: Book Chapter Format, Course Generation Engine, and Code That Never Runs on Our Servers

- **Status:** Proposed (needs founder approval to merge)
- **Date:** 2026-12-16
- **Adds to:** ADR-000 (change control), ADR-002 (curriculum). Keeps every Layer 0 and Layer 1 law.
- **Supersedes:** the 5-beat lesson shape as the format for *new* course content. Existing lessons in `courses/*/module-*.json` keep working and keep their gate.

## Context

1. Ram chose book-style chapters on 2026-12-15: Book > Module > Chapter > Section, one scrolling page per chapter, reading prose mixed with figures the reader operates, quick checks, common mistakes, an explain-back box, a final check and a summary, with every claim tied to a source.
2. The AI Engineering course (49 chapters) is being written to that format as plain JSON, `sweet-nectar/chapter@1`, specified in `docs/chapter-format.md`.
3. The architecture review of 2026-12-16 agreed four engine requirements: a verification layer separate from writing, hard cost caps, chapters generated just before they are needed, and safe code execution. It also found that `apps/web/src/app/api/sandbox/route.ts` ran learner Python on the web server with `execFileSync`, which a public deployment cannot allow.

## Decision

### 1. One chapter format
`sweet-nectar/chapter@1` is the format for all new chapters, hand-written or generated. Its Zod mirror is `packages/schema/src/chapter.ts` (`ChapterSchema`, `BookSchema`, `BookSourcesSchema`). A book lives in `courses/<book>/`: `book.json`, `sources.json`, `chapters/<n>.json`, and engine working files (`drafts/`, `reports/`, `source-text/`).

Figure widgets are data, not code: nine fixed kinds (`distribution`, `tokenizer`, `classify`, `order`, `stepper`, `compare`, `calculator`, `plot`, `scatter2d`). Their maths lives once, in `packages/widget-math`, so the player and the verifier compute the same numbers. Calculator and plot formulas use a small parsed expression language, never `eval`.

### 2. The engine (`packages/course-engine`)
Narrow roles, each with its own prompt, coordinated by code (not by a model):

| Step (playbook) | Code | Model role |
|---|---|---|
| 2 Sources | `fillSourceStore`, `gateSources` (5+ sources, 3+ kinds) | none |
| 3 Curriculum | `planBook`, `inclusionGate` (tier 1 source, or two independent publishers, else parked), `checkPlan` (size cap, prerequisites point backwards) | planner |
| 5 Write | `writeChapter`: format spec + source passages ranked for the chapter + a verified example chapter | writer |
| 6 Verify | `verifyChapter`, separate from writing (below) | solver, auditor |
| Revise | `reviseChapter`, given the exact findings; at most 2 rounds | reviser |

Verification, every chapter:
- Deterministic (also runs in CI as `pnpm gate:chapters`, no model): schema and count rules; citations resolve; quoted passages found word for word in the saved source text; every widget's data checked and its displayed numbers recomputed; Python and JavaScript examples run in the sandbox and their printed output compared; banned filler and forbidden labels; the 150-word prose rule; check structure.
- Model checks: an independent **blind re-solve** of every question without the answer key, and a **claim audit** of every passage against its cited evidence and the computed figure numbers.
- A chapter passes only with zero errors. Score = 100 − 15 per error − 3 per warning, so versions can be compared. Failing chapters go to `drafts/` and are never shown to learners. Passing chapters get the playbook's verification record.

### 3. Cost caps and just-in-time chapters
Every model call is preflighted against per-chapter, per-course and per-learner-per-day caps on its worst case (prompt estimate + `max_tokens`) and refused before sending if it could cross one (`CostLedger`). Defaults: $4 per chapter, $150 per course, $8 per learner per day, 60 chapters per course. `ChapterService` writes a chapter the first time a signed-in learner reaches it, once however many ask, caches it for everyone after, never generates for anonymous visitors, and never makes a learner wait on a person: the answer is always ready, writing, or unavailable with a reason.

Default model for every role: `claude-opus-5-5`, configurable per role.

### 4. Code runs in WebAssembly, never on our servers
- **Learners:** Python runs in their own browser, in Pyodide inside a Web Worker served from our origin (`apps/web/public/pyodide-worker.mjs`, runtime copied from `node_modules` at build). The server route is deleted.
- **Verification and CI:** `@nectar/sandbox/node` runs Python in Pyodide inside a separate Node process started with the Node permission model (no file writes, no child processes, no workers, file reads limited to the Pyodide runtime), an empty environment, a memory ceiling, code-generation-from-strings disabled, the Pyodide JavaScript bridge modules blocked, network globals deleted, and a wall-clock kill. JavaScript runs in a bare `vm` context in the same kind of process.

## Consequences

- The course thread's hand-written chapters and engine chapters share one format, one player and one gate.
- Generated chapters are slower and dearer than a single model call (write + 2 checks + up to 2 revisions), and much harder to get wrong silently.
- Runnable examples are limited to the standard library. Code that calls an API or needs packages is marked `"run": false`.
- Not yet done: the chapter player inside `apps/web` (the course thread's `player.html` is the reference), automatic source discovery (sources are curated by hand first, by decision), a click-through check of rendered chapters on desktop and phone, and moving `@nectar/quality-gates`' own lesson linter off host Python.
- Known limit: Node 22's permission model does not restrict outbound network. The Python sandbox removes Pyodide's routes to JavaScript and the network globals, but a full escape from Pyodide would not be stopped at the network layer. Run verification where outbound network is restricted (CI runners can be), or move to Node's network permission when the runtime is upgraded.
