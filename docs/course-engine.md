# Running the course engine

The engine writes and verifies book chapters in the `sweet-nectar/chapter@1` format
(`docs/chapter-format.md`). Why it is built this way: `docs/adr/003-book-chapter-format-and-course-engine.md`.

## Set up a book

```
courses/<book>/
  sources.json      the curated source list (BookSourcesSchema): id, title, url, kind, tier, publisher
  book.json         the contents (BookSchema); `pnpm engine plan` can draft it
  chapters/         verified chapters, one <n>.json each
```

Model calls need Anthropic credentials: `ant auth login` (or set `ANTHROPIC_API_KEY`).

## Commands

```bash
pnpm engine fetch-sources ai-engineering          # save every source's text to source-text/ (PDFs need poppler's pdftotext)
pnpm engine plan brief.json                       # draft book.json; parks chapters without enough sources
pnpm engine write ai-engineering 2.1 --example ../../courses/ai-engineering/chapters/2.3.json
pnpm engine verify ai-engineering 2.1 --deep      # re-verify a saved chapter, with the model checks
pnpm engine spend                                 # what has been spent, by chapter
pnpm gate:chapters                                # the CI gate: every chapter, deterministic checks only
```

Caps: `--chapter-usd 4 --course-usd 150 --max-chapters 60` (defaults shown). A call that could cross a cap is refused before it is sent.

`write` saves to `chapters/` only when the chapter passes. Otherwise the draft and its findings go to `drafts/<n>.json` and the report to `reports/<n>.json`.

## In the app

`ChapterService.get(book, n, learnerId)` returns `ready` with the chapter, `writing` (poll again), or `unavailable` with a reason. It writes a missing chapter for signed-in learners only, once, and caches it. Call `prefetchNext` when a reader opens a chapter so the next one is usually ready.

## What each check catches

| Code | Meaning |
|---|---|
| `SCHEMA` | the JSON does not match the format |
| `CITE_UNKNOWN`, `SOURCE_UNUSED` | a citation points nowhere; a listed source is never used |
| `QUOTE_NOT_FOUND`, `QUOTE_CLOSE` | a quoted passage is not in the saved source text, or not word for word |
| `WIDGET_*` | figure data that cannot be drawn or computed (probabilities that do not sum to 1, a formula reading an input that does not exist, a plot off its own scale) |
| `CODE_ERROR`, `CODE_OUTPUT_MISMATCH` | an example that fails, or prints something other than the chapter says |
| `RESOLVE_MISMATCH`, `RESOLVE_AMBIGUOUS` | an independent solver picked a different answer, or found two defensible answers |
| `CLAIM_UNSUPPORTED`, `CLAIM_PARTLY` | the claim audit found a claim its evidence does not carry |
| `LOAD_PROSE_RUN` | more than 150 words of prose before a figure, check, table, flow, formula or code |
| `EDITORIAL_*`, `MARKUP_HTML` | filler phrases, forbidden labels, HTML in text |
