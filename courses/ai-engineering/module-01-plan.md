# Module 01 Plan & Gate 1/2 Sign-Off — AI Engineering: How Large Language Models & AI Systems Work

> **Review Chain Completed:** Gate 1 (Module Plan Review) + Gate 2 (Lesson Plan Review) + Gate 4 Loop audited by the **7-Critic Blind Evaluation Council** (Staff Domain SME, Research Completeness, Beginner Learner, Cognitive Scientist, Publishable-Book Editor, Visual SVG Critic, and Adaptivity/Nandini Critic).
> **Supersedes:** Earlier crammed 3-lesson draft (Red-Team score `4.48 / 10` — rejected for 38 unexplained jargon leaks, theatrical AI-slop voice, broken visual math, and prerequisite inversions).

---

## Gate 1 — Module Plan Review

- **Module Title:** `Module 01 · How Large Language Models & AI Systems Work`
- **Entry State:** Reader understands basic everyday software (`if/else`, functions, lists/dicts in Python) and has **zero** prior AI or machine learning knowledge.
- **Exit State (Into Module 02):** Reader can trace any AI request across 5 architectural layers (accounting for frozen pre-training knowledge cutoffs), explain and implement non-overlapping BPE pair merging and token cost budgets, explain and implement subtract-first temperature-scaled softmax sampling with EOS stopping conditions, distinguish Pre-Training vs. SFT + Preference Alignment (RLHF/DPO) vs. Verifiable-Reward RL (RLVR) and validate structured `{role: system/user/assistant}` payloads, and pack a shared stateless context window contiguously without orphaned `'assistant'` turns while accounting for causal self-attention and context rot.
- **Lesson Count & Biological Pacing (`LAW-2.2`):** **5 focused micro-lessons** (**45 min total** = **Part A: How One Answer Happens [1.1–1.3 · 27m]** + consolidation pause + **Part B: How Models Learn & Read Context [1.4–1.5 · 18m]** — `8, 9, 10, 9, 9` min, strictly inside the `25–45 min` arc).
- **Zero Duplication with Module 02:** Module 01.5 owns statelessness, causal self-attention intuition, context rot, and orphan-safe contiguous context packing. Module 02.1 upgrades cleanly to *Instruction Hierarchy, Context Placement & Prompt Versioning*.
- **Strict Linear DAG (Zero Forward-Reference Leaks):**
  - `1.1 (5-Layer AI System)` → `1.2 (Tokens & Subwords)` → `1.3 (Next-Token Prediction, Softmax & Temperature)` → `1.4 (Pre-Training, SFT/RLHF/DPO, RLVR & Chat Roles)` → `1.5 (Stateless Context Windows & Causal Self-Attention)`
- **Progressive Scaffolding Ladder:** `faded` (1.1) → `faded` (1.2) → `debug_repair` (1.3) → `debug_repair` (1.4) → `milestone` (1.5).
- **Multi-Context Diversity (`LAW-5.2`):** Customer Support Policy, Airline Flight Rebooking, Medical Clinic Triage, Freight Dispatch, HR Balances, JSON/XML/UUID Payloads, Non-Latin Scripts (Hindi, Japanese, Arabic), Clinical Dosing vs. Marketing Copy, Real-Estate Tax Rules, Fintech Receipts & Smart Contracts, Financial Filings, Procurement Contracts, and Outage Postmortems (zero cloned scenarios across prose, transfer checks, and FSRS review seeds).

---

## Canonical Primary Research Dossier

| Source ID | Primary Work | Scope Grounded in Module 01 |
| --- | --- | --- |
| `huyen-ai-engineering-2025` | Chip Huyen, *AI Engineering* (O'Reilly, 2025), Ch. 1, 2 & 6 | Five-layer system architecture, frozen knowledge cutoffs, sampling & temperature, stopping conditions, post-training roles |
| `karpathy-minbpe-2025` / `karpathy-llm-deep-dive-2025` | Andrej Karpathy, *minbpe* & *Deep Dive into LLMs* (2025) | Byte-level BPE (`0–255` raw UTF-8 bytes, merges `#256+`, special tokens appended at end), regex pre-tokenization, autoregressive sampling, Pre-Training → SFT/RLHF/DPO → RLVR |
| `sennrich-bpe-2016` | Sennrich, Haddow & Birch, *Neural Machine Translation of Rare Words with Subword Units* (ACL 2016) | Iterative adjacent-pair subword merging avoiding `[UNK]` collapse |
| `vaswani-attention-2017` | Vaswani et al., *Attention Is All You Need* (NeurIPS 2017) | Causal scaled dot-product self-attention `softmax((QK^T + M) / sqrt(d_k))V` |
| `liu-lost-in-the-middle-2024` | Liu et al., *Lost in the Middle: How Language Models Use Long Contexts* (TACL 2024) | U-shaped recall degradation when key evidence sits mid-context |
| `anthropic-context-engineering-2025` | Anthropic, *Effective Context Engineering for AI Agents* (2025) | 2025–2026 context rot (distractor competition, conflicting clauses, multi-hop decay) and compact RAG curation |

---

## Gate 2 — Per-Lesson Plan Sign-Off (Zero-Leak Vocabulary & Alignment Contracts)

### Lesson 1.1 — `l1-five-layer-ai-system` (8 min)
- **Title:** *The Five-Layer AI System: Why a Language Model Is Not the Whole Application*
- **Single Mental Model:** Traditional code executes exact rules; a Large Language Model (LLM) handles variable human language—and reliable AI products wrap it inside five cooperating software layers (Input, Context & Documents, Language Model, Live Tools, Verification), compensating for weights frozen at a knowledge cutoff.
- **Terms Earned Here:** `Large Language Model (LLM)`, `prompt`, `knowledge cutoff`, `hallucination`, `grounding`, the 5 architectural layers.
- **Strictly Banned Here (Zero Leaks):** `temperature`, `token`, `logit`, `softmax`, `MCP`, `RAG`, `prompt-injection`, `eval suite`, `KV-cache`, `attention`.
- **Opening Concrete Phenomenon:** Exact keyword matching (`if "refund" in msg`) vs. natural phrasing and negation—followed by a standalone LLM replying with an invented `"90-day"` rule when the company handbook specifies 30 days.
- **Spoiler-Free Prediction:** Asks *what architectural piece is missing* without revealing `"never handed to the model"` beforehand; Option B uses `"request"` (before `prompt` is defined) and Option C offers a tempting keyword-lookup-table distractor (`mis-rules-replace-llm`).
- **2 True SVG Visuals:**
  1. `traditional_vs_ai_rules`: Dual-lane SVG contrasting literal substring matching against semantic phrasing across 4 messages, with Case 4 showing an explicit `"Missing Fact Socket"`.
  2. `ai_system_map`: Standalone 5-Layer SVG Signal-Flow Schematic with bi-directional `03 Model ⇄ 04 Live Order Tool` loop, Prompt Envelope preview, and high-contrast **BYPASS** breakers.
- **Aligned Lab (`faded`):** `wire_ai_pipeline(query, policy_docs, order_db, user_id)` — uses `detect_topic(query)` offline stub for Layer 1 routing, wires `policy_docs.get(topic)` and `order_db.get(user_id)` with `idiomChecks`, and passes 4 tests including an empty `policy_docs` test verifying the Layer 5 hallucination-blocked branch without `KeyError`.

### Lesson 1.2 — `l2-tokens-and-subwords` (9 min)
- **Title:** *Tokens and Subwords: How Text Becomes Numbers*
- **Single Mental Model:** Neural networks process integers rather than raw letters—a subword tokenizer (Byte Pair Encoding) segments text into reusable pieces mapped to integer IDs, explaining both letter-counting blind spots and token-cost inflation on structured payloads and non-Latin scripts.
- **Terms Earned Here:** `neural network`, `JSON`, `API`, `token`, `vocabulary`, `subword`, `UTF-8`, `Byte Pair Encoding (BPE)`, `[UNK] (unknown token)`.
- **Strictly Banned Here:** `logits`, `softmax`, `temperature`, `SFT`, `RL`, `KV-cache`, `prefill` (outside `systems` tier, where every term is glossed in plain English).
- **Spoiler-Free Prediction:** Presents `'strawberry'` + sample `1,000-word` pretty-printed JSON (`2,740` units, ~2.7×) with three purely mechanistic parallel options (`Fixed single-character IDs`, `Variable-length piece IDs`, `Fixed whole-word IDs`).
- **2 True SVG Visuals:**
  1. `encoding_goldilocks`: Simultaneous 3-strategy comparison on `"Refund policy: $49.99 within 30 days!"` with proportional `N × N` pairwise comparison SVG grids earned cleanly in prose.
  2. `bpe_tokenizer`: Part A = **Canonical 4-step pair-only BPE Fuser** (`0–255` raw UTF-8 single bytes, learned merges starting at **`#256..#259`**: `(l,o)→lo #256`, `(lo,w)→low #257`, `(e,s)→es #258`, `(es,t)→est #259`, with special tokens appended at the end `#50256` / `#100257`, plus regex pre-tokenization noted in `systems`). Part B = Tokenizer inspector + `cl100k_base` attribution for `'strawberry'` (`o200k_base` contrast noted) + **Model-Vision X-Ray** toggle.
- **Aligned Lab (`faded`):** `apply_bpe_merge(tokens, pair)` — authentic single-pass non-overlapping BPE pair merge unpacking `left, right = pair` (works for tuples and lists), zero loop spoilers in starter/applied, tested for odd/even/multiple occurrences, non-mutation, and empty lists.

### Lesson 1.3 — `l3-next-token-and-temperature` (10 min)
- **Title:** *Next-Token Prediction, Probabilities, and Temperature*
- **Single Mental Model:** A language model generates text one token at a time by assigning a raw score (*logit*) to each vocabulary entry, converting temperature-scaled scores into probabilities via *softmax*, sampling one token, appending it, and repeating until an end-of-turn stop token (`EOS`) or `max_output_tokens` cap—so factual accuracy requires grounded context, never `temperature = 0`.
- **Terms Earned Here:** `next-token prediction`, `logit (raw score)`, `softmax`, `temperature`, `exp(x)`, `EOS` stop token, `sampling`, `greedy decoding`, `subtract-first max-shift stability`.
- **Worked Numeric Trace & Contrasting Domain:** Walks `[4.0, 2.0, 1.0]` by subtracting `m = max(logits)` **before** dividing by `temperature` (explaining why dividing first yields `inf - inf = NaN` in floating-point arithmetic at tiny `T`), and contrasts clinical dosing extraction (`T = 0.0`) against creative marketing copy (`T = 0.7`). Concise lab guidance folded into `lab.prompt` (zero uninterrupted math prose wall).
- **1 Deep Glass-Box SVG Visual (`next_token_softmax`):** Synced `Policy Missing (Layer 2 OFF)` vs. `Policy Attached (Layer 2 ON)` switch, `Temperature T` slider (`0.0–1.4`), 4-stage readout, Sampling Ribbon, and grammatical branching tree.
- **Aligned Lab (`debug_repair`):** `softmax_probs(logits, temperature)` — guards `if not logits: return []`, handles greedy `temperature <= 0` placing `1.0` on the first winning index on ties, subtracts `max(logits)` before dividing by `temperature`, and tests `[1000.0, 999.0]` at both `T = 1.0` and extreme tiny `T = 1e-308` (`[1.0, 0.0]`).

### Lesson 1.4 — `l4-how-models-learn` (9 min)
- **Title:** *How Language Models Learn: Pre-Training, Supervised Fine-Tuning, and Reinforcement Learning*
- **Single Mental Model:** Billions of numerical weights are shaped through three sequential stages—Pre-Training (next-token prediction freezing broad knowledge at a cutoff → raw Base completer), Supervised Fine-Tuning (SFT) + Preference Alignment (RLHF / DPO) on curated `system`/`user`/`assistant` dialogues (teaching turn boundaries, helpfulness, and safe refusals → Fast Assistant), and Verifiable-Reward Reinforcement Learning (RLVR → Reasoning Model emitting thinking tokens)—and engineers validate and route chat payloads by task.
- **Terms Earned Here:** `weights (parameters)`, `Pre-Training`, `Base Model`, `Supervised Fine-Tuning (SFT)`, `Preference Alignment (RLHF / DPO)`, `chat roles (system / user / assistant)`, `Verifiable-Reward Reinforcement Learning (RLVR)`, `thinking tokens`, `latency (response wait time)`.
- **Spoiler-Free Opening & Zero Anthropomorphism:** Opening presents only the raw FAQ continuation with zero causal leakage (deferring `weights` and stages to `p-l4-three-objectives`), contrasts a 1-pass SFT password reply against RLVR `Nov 28 → Dec 31` verification, and qualifies OpenAI-compatible chat payloads vs. providers using top-level `system`/`developer` fields.
- **1 True SVG Visual (`training_stages_comparator`):** 3-Stage Objective Funnel + Simultaneous 3-Column Comparison across Support, Calendar Math, and Python Pop-Loop Bug with proportional Latency & Thinking-Token bars.
- **Aligned Lab (`debug_repair`):** `build_chat_request(task_type, system_rule, user_msg)` — validates `task_type` explicitly against `FAST_TASKS` and `REASONING_TASKS` (raising `ValueError` on unknown values), strips message whitespace, returns strictly `{'model', 'messages'}`, and verifies roles/content on both fast and reasoning routes.

### Lesson 1.5 — `l5-context-window-and-attention` (9 min · Module 01 Capstone)
- **Title:** *Stateless Context Windows and Finite Self-Attention*
- **Single Mental Model:** Every model API call is stateless, so your application must resend instructions, evidence, and history inside a shared context window (covering input, generated output, and thinking tokens) where causal self-attention distributes a fixed 100% weight budget strictly backwards across earlier tokens—causing context rot, mid-prompt recall decay, higher TTFT, and higher cost when bloated.
- **Terms Earned Here:** `stateless API`, `HTTP 200`, `shared context window`, `causal self-attention`, `attention weights`, `context rot`, `lost in the middle`, `time to first token (TTFT)`, `Retrieval-Augmented Generation (RAG)`.
- **Causal Accuracy & Systems Nuance:** `p-l5-attention-spotlight` uses the exact **13-word sentence** (*"The trophy did not fit in the suitcase because it was too big/small."*) with the final clue token (`big.` / `small.`) looking strictly **backwards** (`78% / 77%`); `systems` states the causal mask `softmax((QK^T + M) / sqrt(d_k))V` and notes that pinning `system_msg` preserves prefix-cache hits for the static system prefix while evicting early turns invalidates cached states for later turns.
- **2 Linked True SVG Visuals:**
  1. `attention_spotlight`: Causal backward attention beams from final clue token `big.` / `small.` swinging between `trophy (78%)` and `suitcase (77%)` while summing to `100%`.
  2. `context_window_lab`: Physical bounded context tray `[System Rules] [Pages...] [§4.2: 30-Day Rule] [User Query]` with live shrinking attention beam, exact U-Curve recall, super-linear TTFT, and `$2.50 / 1M tokens` cost readout.
- **Aligned Lab (`milestone`):** `pack_context(system_msg, turns, max_tokens)` — explicitly documents `{'role', 'text', 'tokens'}` schema in docstring and bridge prose, raises `ValueError` if `system_msg['tokens'] > max_tokens`, pins `system_msg` at index 0, `break`s immediately on the first turn exceeding remaining budget for strict contiguity, reverses into chronological order, and strips any leading non-`'user'` turns so packed history never starts with an orphaned `'assistant'` message (preventing `HTTP 400` on Claude, Bedrock, Gemini, and vLLM/Llama-3).
