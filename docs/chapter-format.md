# Sweet Nectar chapter format, v1

One chapter is one JSON file: `course/<book-id>/chapters/<number>.json` (for example `course/ai-engineering/chapters/2.3.json`).
The book's contents live in `course/<book-id>/book.json`. Sources shared by a book live in `course/<book-id>/sources.json`.
A generic player renders any chapter in this format; nothing about a chapter is hard-coded in the page.

The format follows the course production playbook (https://claude.ai/artifact/3vZkTxfV5hQMvP2VSA6Tjn).
Field names line up with the repo schema (`packages/schema`, `effulgent-11/sweet-nectar`) where the two overlap,
so a converter can map a chapter onto `LessonSchema` blocks:
mistakes -> `MisconceptionSchema`, check options -> `PredictionOptionSchema`, explainBack -> `transfer_check`,
reviewSeeds -> `ReviewPromptSeedSchema`, paragraph `cites` -> `SourceCitationSchema`.

## Top level

```jsonc
{
  "format": "sweet-nectar/chapter@1",
  "book": "ai-engineering",
  "number": "2.3",                 // module.chapter
  "module": 2,
  "title": "Temperature",          // as in the contents
  "headline": "Why the same prompt gives different answers",   // the chapter's H1
  "objective": "Predict how a temperature setting changes the output and choose one for a task",
  "minutes": 9,                    // honest reading + doing time, 10 to 15 normal
  "prerequisites": ["2.2"],        // chapter numbers whose ideas this chapter uses
  "opener": { ... },
  "sections": [ ... ],             // 3 to 6 teaching sections
  "mistakes": [ ... ],             // 2 to 4
  "explainBack": { ... },
  "finalCheck": [ ... ],           // exactly 3 questions, situations not used in the chapter
  "summary": { ... },
  "sources": [ ... ],
  "invented": [ "..." ],           // every made-up example, named, so the reader is told
  "reviewSeeds": [ ... ],          // 2 to 4 prompts for spaced review later
  "verification": { ... },        // filled by the separate verification pass, never by the writer
  "provenance": { "by": "hand", "model": "claude-opus-5-5", "costUsd": 0, "createdOn": "2026-12-16" }   // optional; by = hand | engine
}
```

## Inline text

Every text field may use a small inline markup and nothing else:
`**bold**` for a new term at the point it is defined, `*italic*`, `` `token` `` for literal tokens, code, field names or model text,
and `[label](https://url)` for links. No HTML.

## opener

```jsonc
{
  "lead": "One or two sentences that make the reader want the answer.",
  "body": ["Paragraph stating the objective in plain words and what earlier idea is needed."],
  "hook": {
    "question": "A prediction the reader makes before reading (ungraded).",
    "options": ["...", "...", "...", "..."],   // 3 or 4
    "best": 1,                                  // index of the best answer
    "resolution": "One or two sentences that settle it. Shown in the summary."
  }
}
```

## sections

```jsonc
{
  "id": "dice",                       // short kebab id, unique in the chapter
  "nav": "Weighted dice",             // 1 to 4 words for the contents rail
  "title": "A model writes by rolling weighted dice",
  "blocks": [ ... ],                  // see Blocks
  "inShort": "One sentence that states the section's single point."
}
```

At least one section holds an interactive `figure`. A quick `check` follows each main point (at least 2 per chapter, at most 1 per section).

## Blocks

| type | fields | use |
|---|---|---|
| `p` | `text`, `cites` (source ids) | a paragraph of prose. Any factual claim carries `cites` |
| `list` | `items` (strings), `ordered` (bool), `cites` | short parallel points |
| `figure` | `id`, `title`, `widget`, `caption`, `cites` | an interactive figure the reader operates (see Widgets) |
| `table` | `id`, `title`, `columns` (strings), `rows` (arrays of strings), `caption`, `cites` | static facts |
| `flow` | `title`, `steps` (strings), `highlight` (index or -1), `caption` | a static left-to-right pipeline diagram |
| `formula` | `text`, `label` (spoken form) | one formula, optional |
| `code` | `lang`, `code`, `caption`, `output`, `run` | a short worked example (under ~30 lines). `output` is the exact expected stdout; python and javascript blocks are run by the verifier in a sandbox and compared, unless `"run": false` (use that for code that calls a network API) |
| `callout` | `title`, `text` | a worked example or a note set apart |
| `check` | `question`, `options` | quick check, see Checks |

Figure titles are numbered by the player ("Figure 1"), so do not number them yourself. Table titles likewise.

## Checks

A quick check, a final-check item and the hook share one shape:

```jsonc
{
  "id": "q1",
  "question": "...",
  "options": [
    { "text": "...", "correct": true, "feedback": "Why it is right." },
    { "text": "...", "feedback": "Why it is wrong, aimed at the mistake that makes it tempting.", "misconception": "m2" }
  ]
}
```
Exactly one option is correct. 3 or 4 options. Every option has feedback of at least one full sentence.
Feedback for a wrong option names what is wrong, never just "Incorrect".
Vary the position of the correct option across a chapter.

## mistakes

```jsonc
{ "id": "m1", "claim": "\"A higher temperature makes the model more creative.\"",
  "whyTempting": "Why a sensible person believes it.",
  "truth": "What is actually true, and how to tell." }
```

## explainBack

```jsonc
{ "prompt": "A teammate asks: ... Answer in two or three sentences.",
  "modelAnswer": "A strong answer in plain words.",
  "mustInclude": ["the scores do not change", "temperature reshapes the probabilities", "the pick is random"] }
```

## finalCheck
Exactly 3 checks (same shape as above). Each is a new situation that did not appear in the chapter and asks the reader to use the idea.

## summary

```jsonc
{ "points": ["3 to 5 bullets"],
  "keyTerms": [ { "term": "Sampling", "definition": "..." } ],
  "next": { "number": "2.4", "title": "Top-k and top-p sampling", "teaser": "One or two sentences that make the next chapter's question felt." } }
```
For the last chapter of the book, `next` is `null`.

## sources

```jsonc
{ "id": "jm-slp3-7",
  "title": "Jurafsky and Martin, Speech and Language Processing, 3rd ed. draft, chapter 7",
  "url": "https://web.stanford.edu/~jurafsky/slp3/7.pdf",
  "kind": "textbook",            // textbook | course | official-docs | practitioner-guide | paper | standard | survey | blog
  "readOn": "2026-12-16",        // the date it was opened and read during production
  "read": "Section 7.4 on sampling, word for word",   // how much was read
  "supports": "What in this chapter rests on it." }
```
A `cites` entry is either a source id string or an object `{ "source": "jm-slp3-7", "locator": "section 7.4", "quote": "verbatim text from the source, under 300 characters" }`.
Use the object form whenever you have the passage open: the verifier checks each quote against the fetched source text, so a quote must be copied exactly.
Every source id used in `cites` must be in `sources`. A claim with no source is left out.
Nothing is written from memory alone. A source that could not be opened is not listed and not relied on.

## invented
A list of plain sentences naming each made-up example or number, for example
"The five tokens and their probabilities in Figures 1 and 2 are made up for teaching."
The player shows these with the sources.

## reviewSeeds

```jsonc
{ "id": "r1", "scenario": "A question for review days later, a fresh situation.", "expectedInvariants": ["what a right answer must contain"] }
```

## verification (written only by the verification pass)

```jsonc
{ "verifiedOn": "2026-12-16",
  "claimsTraced": 24, "claimsFixed": 2, "claimsRemoved": 0,
  "questionsResolved": 8, "questionsFixed": 1,
  "figuresChecked": 2,
  "notes": ["What changed and why."],
  "clickThrough": { "desktop": "pass", "phone": "pass" },
  "engine": { } }   // optional, written by the engine's verifier; validators ignore unknown keys inside verification
```

## Widgets

A `figure` block holds one `widget`. The player implements these kinds. Use only these; pick the one that lets the reader *do* the idea.
All numbers a widget shows are computed by the player from the data in the widget, so tables and figures cannot disagree.

### `distribution`
Next-token probabilities as bars, with optional controls.
```jsonc
{ "kind": "distribution", "prompt": "The best pet is a",
  "tokens": ["dog","cat","rabbit","fish","dragon"], "probabilities": [0.46,0.30,0.12,0.08,0.04],
  "controls": ["roll", "temperature", "topk", "topp", "generate"],   // any subset
  "start": { "temperature": 1.0, "topk": 5, "topp": 1.0 } }
```
`roll` samples one token; `generate` samples 20 and tallies; `temperature` is a 0.1 to 2.0 slider; `topk` a 1..n slider; `topp` a 0.05 to 1.0 slider.

### `tokenizer`
A teaching tokenizer: byte-pair merges applied in order to text the reader types. Shows tokens as chips and a count.
```jsonc
{ "kind": "tokenizer", "merges": [["t","h"],["th","e"],["e","r"], ...],   // applied in order, within words
  "samples": ["the weather", "untokenizable", "naïve 🙂"], "start": "the weather",
  "pricePerMillion": 3.0 }   // optional: shows cost for the token count
```
Spaces start a new word and are attached to the following word as a leading `·`, as many real tokenizers do.

### `classify`
The reader sorts items into buckets and gets per-item feedback.
```jsonc
{ "kind": "classify", "instruction": "Put each task in the layer it belongs to.",
  "buckets": [ { "id": "app", "label": "Application" }, ... ],
  "items": [ { "text": "Writing the system prompt", "bucket": "app", "why": "..." }, ... ] }
```

### `order`
The reader puts steps into order.
```jsonc
{ "kind": "order", "instruction": "...", "items": ["first", "second", "third", ...],   // listed in the correct order; the player shuffles
  "why": "Why this order." }
```

### `stepper`
A step-through of a process. Each step can show a panel: chat messages, code, JSON, or a list of diagram nodes with one lit.
```jsonc
{ "kind": "stepper",
  "nodes": ["User","App","Model","Tool"],          // optional diagram across the top
  "steps": [
    { "title": "The app sends the request", "text": "...", "active": [1,2],   // nodes lit at this step
      "panel": { "kind": "messages", "messages": [ { "role": "user", "text": "..." } ] } },
    { "title": "...", "text": "...", "panel": { "kind": "code", "lang": "json", "code": "{...}" } }
  ] }
```
Panel kinds: `messages` (roles: system, user, assistant, tool), `code` (with `lang`), `text`.

### `compare`
The reader switches between variants and sees what changes.
```jsonc
{ "kind": "compare", "label": "Prompt version",
  "variants": [ { "name": "Vague", "panes": [ { "title": "Prompt", "text": "...", "mono": true }, { "title": "What comes back", "text": "...", "mono": true } ], "note": "..." }, ... ] }
```

### `calculator`
Sliders in, computed numbers out.
```jsonc
{ "kind": "calculator",
  "inputs": [ { "id": "inTok", "label": "Input tokens per request", "min": 100, "max": 20000, "step": 100, "value": 2000 },
              { "id": "price", "label": "Price per million input tokens ($)", "min": 0.1, "max": 15, "step": 0.1, "value": 3 } ],
  "outputs": [ { "label": "Cost per request", "expr": "inTok * price / 1000000", "format": "usd" } ],
  "note": "..." }
```
`expr` uses input ids, numbers, `+ - * / ^ ( )`, and `min max abs sqrt log log2 exp round floor ceil`.
`format`: `usd`, `pct` (value 0..1), `int`, `ms`, `s`, `gb`, `num` (2 significant decimals), `x` (a multiple, like 3.2x).

### `plot`
A curve the reader reshapes with sliders.
```jsonc
{ "kind": "plot", "x": { "label": "Number of test cases", "min": 10, "max": 1000 },
  "y": { "label": "Margin of error", "min": 0, "max": 0.3, "format": "pct" },
  "inputs": [ { "id": "p", "label": "Pass rate", "min": 0.05, "max": 0.95, "step": 0.05, "value": 0.8 } ],
  "series": [ { "label": "95% margin", "expr": "1.96 * sqrt(p * (1 - p) / x)" } ],
  "marker": { "label": "Your test set", "x": 100 } }   // optional, the marker x is draggable
```

### `scatter2d`
Points in a 2D space with a movable query point; shows the nearest points and their similarity.
```jsonc
{ "kind": "scatter2d", "metric": "cosine",   // cosine | euclidean
  "points": [ { "label": "refund policy", "x": 0.8, "y": 0.3, "group": "billing" }, ... ],
  "query": { "label": "can I get my money back", "x": 0.75, "y": 0.35 }, "k": 3,
  "note": "Real embeddings have hundreds of dimensions; two are shown so you can see them." }
```
