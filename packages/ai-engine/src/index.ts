import type { ConceptNode, LearnerProfile } from '@nectar/schema';
export type { ConceptNode };

export const TUTOR_IDENTITY = {
  name: 'Nandini',
  role: 'Personal Mentor',
  forbiddenUiLabels: [
    'Socratic AI Tutor',
    'Active Companion',
    'AI-Native Studio',
    'AI Assistant',
  ],
} as const;

export type HintRung = 0 | 1 | 2 | 3 | 4;

export type DepthTier = 'foundational' | 'applied' | 'systems';

export type TutorMode =
  | 'socratic_hint'
  | 'curiosity_detour'
  | 'transfer_quiz'
  | 'evaluate_blind_quiz';

export type TutorDirective =
  | 'conceptual_nudge'
  | 'narrow_scope'
  | 'worked_parallel_analogy'
  | 'direct_show_plus_transfer';

export interface PendingQuizSeed {
  id: string;
  scenario: string;
  expectedInvariants: string[];
}

export interface TutorTurnContext {
  profile: LearnerProfile;
  conceptId: string;
  currentHintRung: HintRung;
  learnerMessage: string;
  failedTestNames: string[];
  activeWidgetSummary: string;
  detectedMisconceptionId?: string;
  isExplicitDetour?: boolean;
  activeDepth?: DepthTier;
  pendingQuizSeed?: PendingQuizSeed | null;
}

export interface TutorPlan {
  tutorName: typeof TUTOR_IDENTITY.name;
  mode: TutorMode;
  nextHintRung: HintRung;
  directive: TutorDirective;
  allowFullSolution: boolean;
  mustTriggerTransferVariant: boolean;
  isCuriosityDetour: boolean;
  maxSentences: number;
  guardrails: string[];
}

export interface NandiniReply {
  plan: TutorPlan;
  message: string;
  followUpSuggestion?: string;
  detourTitle?: string;
  transferPrompt?: string;
  quizSeed?: PendingQuizSeed;
  quizResolved?: boolean;
}

const ANSWER_DEMAND_RE = /\b(just give me|tell me|show me|give me) the (answer|solution|code)\b/i;
const DETOUR_RE =
  /\b(why does|why do|why not|why can'?t|why doesn'?t|why don'?t|how does|how do|what if|explain why|walk me through|tangent|curious|deep dive|unpack|unrelated|side question|connect to|contrast|javascript|java)\b/i;
const QUIZ_RE = /\b(quiz me|test me|blind check|recall check)\b/i;
const DEPTH_UNPACK_RE = /\b(walk me through|unpack|at the (foundational|applied|systems) level)\b/i;

const QUIZ_STOP_WORDS = new Set([
  'the',
  'and',
  'with',
  'from',
  'that',
  'this',
  'into',
  'have',
  'will',
  'does',
  'your',
  'only',
  'each',
  'when',
  'layer',
  'data',
  'missing',
  'model',
  'models',
  'because',
  'about',
  'what',
  'they',
  'them',
  'than',
  'more',
  'less',
  'also',
  'very',
  'some',
  'such',
  'their',
  'there',
  'which',
  'where',
  'while',
  'would',
  'could',
  'should',
  'must',
  'rather',
]);

const DOMAIN_SHORT_TOKENS = new Set([
  'sft',
  'rl',
  'rrf',
  'bpe',
  'rag',
  'sql',
  'cli',
  'utf',
  'kv',
  'api',
  'llm',
  'exp',
  'max',
]);

function normalizeStem(word: string): string {
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && word.endsWith('es')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

function tokensMatch(a: string, b: string): boolean {
  if (a === b) return true;
  const sa = normalizeStem(a);
  const sb = normalizeStem(b);
  if (sa === sb) return true;
  if (sa.length >= 5 && sb.length >= 5 && sa.slice(0, 5) === sb.slice(0, 5)) return true;
  return false;
}

function tokenizeSignificant(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, ' ')
    .split(/\s+/)
    .filter((w) => (w.length > 2 || DOMAIN_SHORT_TOKENS.has(w)) && !QUIZ_STOP_WORDS.has(w));
}

function lowerFirst(sentence: string): string {
  if (!sentence) return sentence;
  // Preserve leading acronyms or proper nouns like BM25, JSON, Python, SQL, UTF-8, Large Language Model
  if (/^(BM25|JSON|Python|SQL|UTF-8|RRF|SFT|RL|API|HTTP|JavaScript|Java)\b/.test(sentence)) {
    return sentence;
  }
  return sentence.charAt(0).toLowerCase() + sentence.slice(1);
}

function stripTrailingPeriod(text: string): string {
  return text.trim().replace(/\.$/, '');
}

function resolveRequestedDepth(ctx: TutorTurnContext): DepthTier {
  const match = ctx.learnerMessage.match(/\b(foundational|applied|systems)\b/i);
  if (match?.[1]) {
    const matched = match[1].toLowerCase();
    if (matched === 'foundational' || matched === 'applied' || matched === 'systems') {
      return matched;
    }
  }
  return ctx.activeDepth ?? ctx.profile.defaultDepth;
}

function detectMisconceptionClaim(message: string): string | null {
  if (
    /\b(temp(erature)?\s*(is\s*|at\s*|=?\s*)?(0|zero)\b.*\b(truth|fact|accura|stop|prevent|eliminat|no hallucinat|honest|fix)|fact[\s-]?check(er|ing)?|makes it truthful)\b/i.test(
      message
    )
  ) {
    return `Not quite—a language model has no built-in fact checker, and \`temperature = 0\` never checks truth. It simply switches softmax to greedy decoding, deterministically selecting whichever token has the highest raw logit. If the verified policy is missing from the prompt, \`T = 0\` locks onto the exact same fabricated continuation every time; attaching the real source text in Layer 2 is what moves the logits onto the true answer.`;
  }

  if (
    /\b(reads?|sees?|processes?)\s+(one\s+)?(letter|character)s?\s+(at a time|individually|by letter|directly)\b/i.test(
      message
    ) ||
    /\bletter[\s-]by[\s-]letter\b/i.test(message)
  ) {
    return `That intuition breaks down right at the tokenizer boundary. Language models never receive individual letters—Byte Pair Encoding merges frequent substrings into integer IDs before the network ever runs. Because \`'strawberry'\` arrives as fused chunks like \`['str', 'aw', 'berry']\`, the model cannot directly inspect the letters sealed inside \`'berry'\`.`;
  }

  if (/\b(one|1|every|each)\s+word\b.*\b(one|1|single)\s+token\b/i.test(message)) {
    return `Not quite—one whitespace word only approximates one token on plain English prose. JSON braces, quotes, colons, camelCase identifiers, and non-Latin scripts fragment into far more subword or UTF-8 byte tokens, which is why a 1,000-word payload can quietly bill nearly 2,740 tokens.`;
  }

  if (
    /\b(remembers?|stores?|keeps?)\s+(previous|prior|past|earlier)\s+(messages?|turns?|history|conversation)\b/i.test(
      message
    ) ||
    /\b(model|api)\s+is\s+stateful\b/i.test(message)
  ) {
    return `Actually, model APIs are strictly stateless—the server keeps zero memory once a turn completes. A chat thread only feels continuous because your application resends the system rules and prior turns inside every new request's context window.`;
  }

  if (
    /\b(silently\s+truncat|deletes?\s+the\s+middle|drops?\s+middle\s+pages|cutting\s+off\s+the\s+middle)\b/i.test(
      message
    )
  ) {
    return `The API isn't silently deleting middle pages—you are still billed for every token in the window and Time to First Token climbs across all of them. Accuracy drops because finite self-attention weight is spread across hundreds of irrelevant pages, starving the buried clause (“lost in the middle”).`;
  }

  if (
    /\b(stores?|has|keeps?)\s+(private|company|internal|our)\s+(records?|database|data|policies|handbook)\b/i.test(
      message
    ) ||
    /\b(looks?\s+up|queries?)\s+(our|the|private)\s+database\s+(directly|automatically|internally)\b/i.test(
      message
    )
  ) {
    return `A language model's weights do not store or query your private database. Unless your application supplies authoritative documents in Layer 2 and fetches live records through Layer 4 tools, the model only has training-time text patterns to extrapolate from—which is why it invents fluent but false policies.`;
  }

  if (
    /\b(higher|raising|increase)\s+temp.*(cautious|careful|accurate|refuse)\b/i.test(message)
  ) {
    return `Raising temperature above \`1.0\` does not make the model more cautious—it divides logits by a larger number, flattening probability gaps and making low-ranked or fabricated tokens more likely to be sampled.`;
  }

  if (
    /\b(base model).*(lacks? knowledge|didn'?t see|missing training data)\b/i.test(message) ||
    /\b(lower|zero)\s+temp.*(base model)\b/i.test(message)
  ) {
    return `The failure isn't missing knowledge or sampling randomness—it's the training objective. A pre-trained base model optimizes raw document continuation, so even at \`T = 0\` it naturally continues an FAQ list; answering reliably requires an SFT or RL post-trained model paired with structured \`system\`, \`user\`, and \`assistant\` roles.`;
  }

  if (
    /\b(python).*(new|fresh)\s+(list|bucket|default)\s+(every|each)\s+call\b/i.test(message)
  ) {
    return `Unlike JavaScript, Python does not evaluate default arguments on every call. The \`def\` statement evaluates \`bucket=[]\` once when the function is created and stores that single list in \`func.__defaults__\`, so every call mutates the same object unless you guard with \`bucket=None\`.`;
  }

  return null;
}

function buildDepthUnpackWalkthrough(concept: ConceptNode, depth: DepthTier): string {
  switch (concept.id) {
    case 'five-layer-ai-system':
      if (depth === 'foundational') {
        return `At the **foundational** level, picture a sharp customer-support agent sitting in an empty room with no binder and no computer terminal. If a caller asks about your return window or order #4821, the agent can speak fluently—but without the policy binder (**Layer 2: Context & Documents**) and live terminal (**Layer 4: Live Tools**), they can only guess. Adding **Layer 5: Verification** acts like a supervisor who stops any reply that lacks a real lookup.`;
      }
      if (depth === 'applied') {
        return `At the **applied** level, treat the model call as one pure step inside an explicit pipeline: \`retrieve_policy(query)\` populates Layer 2, \`fetch_order(order_id)\` populates Layer 4, and only then does your app invoke the language model with both payloads attached. Before returning text to the user, a deterministic Layer 5 gate checks that required citations or order fields actually exist—and degrades cleanly to a fallback when either source is absent.`;
      }
      return `At the **systems** level, the five-layer split separates probabilistic synthesis from deterministic state ownership. Layer 1 enforces schema and prompt-boundary hygiene, Layer 2 bounds recall latency via indexed retrieval, Layer 3 isolates GPU inference behind stateless calls, Layer 4 executes idempotent read/write tools with strict auth scopes, and Layer 5 enforces hard post-conditions so ungrounded generations never cross the trust boundary.`;

    case 'subword-tokenization-budget':
      if (depth === 'foundational') {
        return `At the **foundational** level, think of a tokenizer as a pre-built sticker book of common word pieces. Everyday English words like \`'refund'\` often get one sticker, while a rare word or dense punctuation gets built out of several tiny stickers—and the neural network only ever sees the sticker ID numbers, never the individual letters printed on them.`;
      }
      if (depth === 'applied') {
        return `At the **applied** level, replace \`len(text.split())\` with the model's actual tokenizer before setting rate limits or prompt budgets. Structured JSON payloads packed with braces, quotes, colons, and camelCase keys routinely expand to **2.5x–3x** their whitespace word count, and translating templates into non-Latin scripts like Hindi can double monthly token bills overnight without adding a single sentence.`;
      }
      return `At the **systems** level, Byte Pair Encoding starts from the 256 raw UTF-8 bytes and greedily merges the highest-frequency adjacent pairs until reaching the target vocabulary size. That compression ratio directly controls Transformer prefill cost: because self-attention scales quadratically with token count \`N\`, poor byte-per-token compression on code or non-Latin scripts increases both memory bandwidth and Time to First Token.`;

    case 'next-token-softmax-temperature':
      if (depth === 'foundational') {
        return `At the **foundational** level, a language model never writes a whole answer in secret—it scores every candidate next word one step at a time. **Temperature** simply dials how sharply those scores turn into probabilities: \`T = 0\` always picks the single highest-scoring candidate, while higher \`T\` spreads probability to runner-ups. Neither setting invents facts that aren't already supported by the prompt.`;
      }
      if (depth === 'applied') {
        return `At the **applied** level, use \`T = 0.0–0.2\` for deterministic extraction, routing, and code repair where repeatable output matters, and \`T = 0.6–0.9\` when varied phrasing helps. Crucially, never use \`T = 0\` as an anti-hallucination knob: when verified documents are missing, greedy decoding simply locks onto the same ungrounded guess with 100% repeatability.`;
      }
      return `At the **systems** level, softmax computes \`p_i = exp((z_i - m) / T) / sum_j exp((z_j - m) / T)\`. Always guard \`T <= 0\` with an explicit greedy \`argmax\` branch before dividing, and subtract \`m = max(scaled)\` before calling \`exp()\`—the shift cancels algebraically between numerator and denominator while preventing IEEE-754 \`OverflowError\` on large logits.`;

    case 'training-stages-and-chat-roles':
      if (depth === 'foundational') {
        return `At the **foundational** level, imagine three apprenticeships for the same writer. **Pre-Training** reads millions of web pages so they can continue any sentence naturally; **Supervised Fine-Tuning (SFT)** teaches them to answer questions cleanly when handed a structured dialogue; **Reinforcement Learning (RL)** trains them to pause, verify multi-step logic, and catch subtle errors before answering.`;
      }
      if (depth === 'applied') {
        return `At the **applied** level, match model stage to workload and always send structured \`messages\` arrays with explicit \`system\` and \`user\` roles instead of concatenated raw text. Route high-volume classification or extraction to a fast SFT model to avoid paying thinking-token latency, and reserve RL reasoning models for multi-step debugging or verification tasks where accuracy dominates.`;
      }
      return `At the **systems** level, post-training reshapes the same parameter tensor under shifted objectives: SFT minimizes cross-entropy specifically over assistant-role spans delimited by special role tokens, while RL optimizes reward-weighted trajectories with verifiable outcomes. Without those role boundaries in the serialized prompt, even a post-trained model loses separation between trusted instructions and untrusted user input.`;

    case 'stateless-context-and-attention':
      if (depth === 'foundational') {
        return `At the **foundational** level, picture a desk with a single spotlight that always shines at 100% brightness. Because every API call is **stateless**, the server clears the desk after each reply and your app lays the papers back out next turn. If you pile 120 unrelated pages onto the desk, the spotlight spreads so thin that key facts buried in the middle blur out.`;
      }
      if (depth === 'applied') {
        return `At the **applied** level, pack prompts as a strict contiguous sliding window: reserve \`system_msg\` at index 0, walk backwards from the newest turn, and **break immediately** on the first turn that exceeds remaining token budget. Never skip a large turn to pull in an older small turn—creating a chronological gap breaks pronouns and follow-up references.`;
      }
      return `At the **systems** level, each Transformer layer computes \`softmax(QK^T / sqrt(d_k))V\` over all \`N\` active tokens, meaning attention weights sum to 1 across the entire prompt while KV-cache memory and prefill latency grow sharply with \`N\`. Keeping context compact via targeted retrieval beats dumping 200k raw tokens on recall accuracy, Time to First Token, and per-request cost.`;

    case 'cosine-boundary-integrity':
      if (depth === 'systems') {
        return `At the **systems** level, normalizing embeddings to unit L2 norm reduces cosine similarity to an inner product \`dot(a, b)\`, letting ANN indexes score direction at SIMD speed—yet no metric can recover facts that chunking severed across boundaries.`;
      }
      return `At the **${depth}** level, cosine similarity measures angle alone by dividing out vector magnitude \`‖A‖·‖B‖\`. Keeping semantic clauses intact across chunk boundaries ensures the embedded vector points toward the full meaning rather than a truncated fragment.`;

    case 'hybrid-retrieval-rrf':
      if (depth === 'systems') {
        return `At the **systems** level, BM25 scores follow an unbounded TF-IDF distribution while cosine similarities lie in \`[-1, 1]\`. Reciprocal Rank Fusion \`1 / (k + rank)\` maps both retrievers onto a shared monotonic rank scale where \`k = 60\` prevents a single uncalibrated #1 hit from swamping dual consensus.`;
      }
      return `At the **${depth}** level, pairing BM25 lexical matching with dense semantic search catches both exact identifiers like \`ERR_409\` and paraphrased concepts—and fusing by rank with \`k = 60\` merges them cleanly without brittle score normalization.`;

    case 'python-mutable-defaults':
      if (depth === 'systems') {
        return `At the **systems** level, CPython executes the \`def\` bytecode once at module load, binds the evaluated default tuple to \`func.__defaults__\`, and reuses those exact object references on every call where the argument is omitted.`;
      }
      return `At the **${depth}** level, default parameter values in Python are created once when \`def\` runs, not per invocation. Using \`bucket=None\` and allocating \`[]\` inside the function body restores fresh per-call state isolation.`;

    default: {
      const bridge = concept.crossDomainBridges[0]?.bridgeNote;
      const counter = concept.misconceptions[0]?.diagnosticCounterExample;
      const detail =
        depth === 'systems'
          ? (counter ?? bridge ?? concept.title)
          : (bridge ?? counter ?? concept.title);
      return `At the **${depth}** level, the heart of **${concept.title}** is keeping the invariant explicit: ${detail}`;
    }
  }
}

function buildConceptCuriosityDetour(
  ctx: TutorTurnContext,
  concept: ConceptNode,
  primaryMisconception: ConceptNode['misconceptions'][number] | undefined
): string {
  if (DEPTH_UNPACK_RE.test(ctx.learnerMessage)) {
    return buildDepthUnpackWalkthrough(concept, resolveRequestedDepth(ctx));
  }

  switch (concept.id) {
    case 'five-layer-ai-system':
      return `A language model's weights are a frozen snapshot of statistical patterns learned during training—it has no live network socket into your database and no hidden shelf of private handbooks. Without **Layer 2 (Context & Documents)** to attach authoritative policies and **Layer 4 (Live Tools)** to fetch real-time records like an order status, the model has only general language priors to draw from, so it generates a fluent guess instead of reporting missing data. Surrounding the model with retrieval, live tools, and **Layer 5 (Verification)** lets deterministic software own truth while the model handles language.`;

    case 'subword-tokenization-budget':
      return `Writing Python succeeds because frequent keywords and patterns (\`def\`, \`return\`, \`for\`) align cleanly with common subword tokens seen millions of times during training. Counting letters inside \`'strawberry'\` hits a blind spot created before the neural network ever runs: a Byte Pair Encoding tokenizer compresses the word into fused integer IDs such as \`['str', 'aw', 'berry']\`. Because \`'berry'\` enters as a single opaque integer—never five separate letter tokens—the model cannot inspect the individual \`'r'\` characters directly.`;

    case 'next-token-softmax-temperature':
      return `Temperature never inspects factual truth—it only divides raw candidate scores (logits) before **softmax** turns them into next-token probabilities. Setting \`T = 0\` switches to greedy decoding, which deterministically picks whichever token scored highest at each step. If the real 30-day refund policy was never attached in the prompt, the model's top-scoring continuation can still be a plausible invented \`'90-day'\` rule—\`T = 0\` just makes that same fabrication repeat identically every single time until verified context shifts the logits.`;

    case 'training-stages-and-chat-roles':
      return `**Pre-Training** optimizes one objective: predict the next token that naturally continues an internet document. On web pages, a numbered question like \`"1. How do I reset my password?"\` is frequently followed by \`"2. How do I update my billing address?"\` rather than an answer, so a raw base model faithfully extends the FAQ list. **Supervised Fine-Tuning (SFT)** paired with structured \`system\`, \`user\`, and \`assistant\` roles is what trains those same weights to answer a user turn cleanly and stop.`;

    case 'stateless-context-and-attention':
      return `A 200k-token context window is a capacity limit, not a guarantee of crisp recall. Every token in the prompt competes for the same fixed **100% self-attention budget**, so dumping hundreds of irrelevant pages into the prompt dilutes attention weight on the exact clause buried in the middle (“lost in the middle”). Because every API call is also **stateless**, resending a massive bundle on every turn multiplies Time to First Token latency and input billing—retrieving only the focused passages you need wins on accuracy, speed, and cost.`;

    case 'cosine-boundary-integrity':
      return `Cosine similarity divides the dot product by both vector lengths (\`‖A‖·‖B‖\`), projecting every embedding onto the unit sphere. Scaling a vector by 3x changes its Euclidean distance dramatically, yet its angle θ—and therefore its cosine similarity—stays identical: length vanishes, direction decides rank.`;

    case 'hybrid-retrieval-rrf':
      return `Adding raw BM25 and cosine scores fails because BM25 scores are unbounded (often reaching 25–40) while cosine stays inside \`[-1, 1]\`, letting one scale drown the other. **Reciprocal Rank Fusion** merges rank positions instead, and the constant \`k = 60\` dampens extreme rank-1 dominance—so dual consensus (#2 in both lists → \`0.0323\`) cleanly outranks a noisy one-sided #1/#100 hit (\`0.0226\`).`;

    case 'python-mutable-defaults': {
      const knowsJs = ctx.profile.domainBackgrounds.some((b) => /js|javascript|typescript/i.test(b));
      const jsLead =
        knowsJs || /javascript|java|contrast/i.test(ctx.learnerMessage)
          ? `In JavaScript, default parameters like \`function f(bucket = [])\` re-evaluate freshly on every call. Python takes the opposite design: `
          : `In Python, `;
      return `${jsLead}\`def\` is an executable statement that evaluates default arguments once at function definition time and caches them on \`func.__defaults__\`. Every call that omits \`bucket\` mutates that same list object until you switch to \`bucket=None\` and allocate a fresh list inside the body.`;
    }

    default:
      return primaryMisconception
        ? `${primaryMisconception.diagnosticCounterExample} Keeping that boundary concrete makes **${concept.title}** much easier to apply once you step back into the lesson.`
        : `Think of **${concept.title}** in terms of the single invariant it protects, then test where that invariant breaks on a minimal concrete input.`;
  }
}

function evaluateBlindQuizAnswer(
  learnerMessage: string,
  seed: PendingQuizSeed
): {
  matched: string[];
  missing: string[];
  passed: boolean;
} {
  const learnerTokens = tokenizeSignificant(learnerMessage);
  const matched: string[] = [];
  const missing: string[] = [];

  for (const inv of seed.expectedInvariants) {
    const invTokens = tokenizeSignificant(inv);
    if (invTokens.length === 0) {
      missing.push(inv);
      continue;
    }
    const hitCount = invTokens.filter((it) =>
      learnerTokens.some((lt) => tokensMatch(lt, it))
    ).length;
    const requiredHits = invTokens.length >= 5 ? 2 : 1;
    if (hitCount >= requiredHits) {
      matched.push(inv);
    } else {
      missing.push(inv);
    }
  }

  const threshold = Math.max(1, Math.ceil(seed.expectedInvariants.length / 2));
  return {
    matched,
    missing,
    passed: seed.expectedInvariants.length > 0 && matched.length >= threshold,
  };
}

/**
 * Deterministic Socratic State Machine powering Nandini.
 */
export function planTutorTurn(ctx: TutorTurnContext): TutorPlan {
  const demandsAnswer = ANSWER_DEMAND_RE.test(ctx.learnerMessage);
  const wantsNewQuiz = QUIZ_RE.test(ctx.learnerMessage);
  const wantsDetour =
    Boolean(ctx.isExplicitDetour) ||
    (DETOUR_RE.test(ctx.learnerMessage) &&
      ctx.failedTestNames.length === 0 &&
      !demandsAnswer &&
      !wantsNewQuiz);

  const backgroundHint =
    ctx.profile.domainBackgrounds.length > 0
      ? `CONTRASTIVE-BACKGROUND: Learner is familiar with [${ctx.profile.domainBackgrounds.join(', ')}]—use clean contrasts when helpful without talking down.`
      : null;

  if (wantsNewQuiz) {
    return {
      tutorName: TUTOR_IDENTITY.name,
      mode: 'transfer_quiz',
      nextHintRung: ctx.currentHintRung,
      directive: 'conceptual_nudge',
      allowFullSolution: false,
      mustTriggerTransferVariant: false,
      isCuriosityDetour: false,
      maxSentences: 4,
      guardrails: [
        `IDENTITY: Speak as ${TUTOR_IDENTITY.name}—lucid, warm, intellectually respectful, zero robotic AI buzzwords.`,
        'BLIND-RECALL: Present a crisp transfer scenario without giving away expected invariants or leaking code.',
        ...(backgroundHint ? [backgroundHint] : []),
      ],
    };
  }

  if (wantsDetour) {
    return {
      tutorName: TUTOR_IDENTITY.name,
      mode: 'curiosity_detour',
      nextHintRung: ctx.currentHintRung,
      directive: 'conceptual_nudge',
      allowFullSolution: false,
      mustTriggerTransferVariant: false,
      isCuriosityDetour: true,
      maxSentences: 5,
      guardrails: [
        `IDENTITY: Speak as ${TUTOR_IDENTITY.name}—lucid, warm, intellectually respectful, zero robotic AI buzzwords.`,
        'Answer the curiosity detour concisely and accurately at publishable-book clarity.',
        'Link back to the active concept cleanly so the learner can return with zero friction.',
        ...(backgroundHint ? [backgroundHint] : []),
      ],
    };
  }

  if (ctx.pendingQuizSeed) {
    return {
      tutorName: TUTOR_IDENTITY.name,
      mode: 'evaluate_blind_quiz',
      nextHintRung: ctx.currentHintRung,
      directive: 'conceptual_nudge',
      allowFullSolution: false,
      mustTriggerTransferVariant: false,
      isCuriosityDetour: false,
      maxSentences: 4,
      guardrails: [
        `IDENTITY: Speak as ${TUTOR_IDENTITY.name}—lucid, respectful, colleague-to-colleague prose; never use generic AI filler.`,
        'ANTI-SYCOPHANCY: Grade strictly against the expected causal invariants without empty praise.',
        'ANTI-SPOILER: Never spill reference code or revert to lab starter-code prompts while evaluating blind recall.',
        ...(backgroundHint ? [backgroundHint] : []),
      ],
    };
  }

  const step = ctx.profile.tutorCadence === 'direct_coach' && ctx.currentHintRung === 0 ? 2 : 1;
  const nextRung = Math.min(4, ctx.currentHintRung + step) as HintRung;

  const directiveMap: Record<Exclude<HintRung, 0>, TutorDirective> = {
    1: 'conceptual_nudge',
    2: 'narrow_scope',
    3: 'worked_parallel_analogy',
    4: 'direct_show_plus_transfer',
  };

  const directive = directiveMap[nextRung === 0 ? 1 : nextRung];
  const allowFullSolution = nextRung === 4;

  const guardrails = [
    `IDENTITY: Speak as ${TUTOR_IDENTITY.name}—lucid, respectful, colleague-to-colleague prose; never use generic AI filler.`,
    'ANTI-SYCOPHANCY: Never praise or validate incorrect reasoning; test flaws against concrete evidence.',
    `LIVE-CONTEXT: Ground your reply in active state (${ctx.activeWidgetSummary}).`,
    demandsAnswer && !allowFullSolution
      ? 'ANTI-SPOILER: Learner requested direct answer early—decline kindly and deliver the calibrated rung nudge instead.'
      : 'Keep tone calm, respectful, and intellectually honest.',
  ];

  if (backgroundHint) {
    guardrails.push(backgroundHint);
  }

  if (ctx.detectedMisconceptionId) {
    guardrails.push(
      `MISCONCEPTION-TARGET: Explicitly confront "${ctx.detectedMisconceptionId}" via a counter-example.`
    );
  }

  return {
    tutorName: TUTOR_IDENTITY.name,
    mode: 'socratic_hint',
    nextHintRung: nextRung,
    directive,
    allowFullSolution,
    mustTriggerTransferVariant: nextRung === 4,
    isCuriosityDetour: false,
    maxSentences: nextRung === 4 ? 5 : 3,
    guardrails,
  };
}

/**
 * Composes a crisp, publishable-clarity contextual coaching reply from Nandini
 * grounded directly in the active ConceptNode, live widget state, failing tests,
 * and learner backgrounds—working out of the box with zero API keys while remaining
 * ready to wrap an optional LLM provider under the exact same TutorPlan guardrails.
 */
export function composeNandiniReply(
  ctx: TutorTurnContext,
  concept: ConceptNode,
  referenceSnippet?: string
): NandiniReply {
  const plan = planTutorTurn(ctx);
  const primaryMisconception =
    concept.misconceptions.find((m) => m.id === ctx.detectedMisconceptionId) ??
    concept.misconceptions[0];
  const reviewSeed = concept.reviewSeeds[0];
  const firstFailed = ctx.failedTestNames[0];

  // Active Study Mode: "Quiz me blind" (preserves hint rung)
  if (plan.mode === 'transfer_quiz') {
    const alternateSeed =
      ctx.pendingQuizSeed &&
      concept.reviewSeeds.length > 1 &&
      ctx.pendingQuizSeed.id === concept.reviewSeeds[0]?.id
        ? concept.reviewSeeds[1]
        : reviewSeed;
    const seed = alternateSeed ?? reviewSeed;

    return {
      plan,
      quizSeed: seed,
      message: seed
        ? `Close the notes for a moment and test the invariant cold: ${seed.scenario}`
        : `Without looking back at the explanation, state the single core invariant behind **${concept.title}** and name one case where it breaks.`,
      followUpSuggestion:
        'Reply with your diagnosis—I will check it strictly against the underlying invariants.',
    };
  }

  // Active Study Mode: Grade learner's reply to a pending blind recall quiz
  if (plan.mode === 'evaluate_blind_quiz' && ctx.pendingQuizSeed) {
    const seed = ctx.pendingQuizSeed;

    if (ANSWER_DEMAND_RE.test(ctx.learnerMessage)) {
      const leadMissing = seed.expectedInvariants[0];
      return {
        plan,
        quizResolved: false,
        message: leadMissing
          ? `Hold off on peeking just yet—try naming the causal failure in your own words first. Start with this piece: which mechanism determines how **${leadMissing.split(' ').slice(0, 4).join(' ')}** behaves here?`
          : `Hold off on peeking just yet—name the single mechanism that fails in this scenario and what concretely repairs it.`,
        followUpSuggestion: 'Take one quick shot in 1–2 sentences.',
      };
    }

    const evaluation = evaluateBlindQuizAnswer(ctx.learnerMessage, seed);

    if (evaluation.passed) {
      const nailedText = evaluation.matched.map((inv) => `**${inv}**`).join('; ');
      const nuanceTail =
        evaluation.missing.length > 0
          ? ` One extra nuance worth keeping sharp: ${evaluation.missing[0]}.`
          : '';
      return {
        plan,
        quizResolved: true,
        message: `Solid diagnosis—you nailed the core mechanism: ${nailedText}.${nuanceTail}`,
        followUpSuggestion: 'Try another scenario or return to the lesson.',
      };
    }

    const missingFocus = evaluation.missing[0];
    const askedForNudge =
      evaluation.matched.length === 0 && /\b(nudge|hint|stuck|help)\b/i.test(ctx.learnerMessage);

    if (askedForNudge) {
      return {
        plan,
        quizResolved: false,
        message: missingFocus
          ? `Here is a focused nudge without giving it away: start by tracing what handles **${missingFocus.split(' ').slice(0, 5).join(' ')}** in this scenario.`
          : `Here is a focused nudge: name the single mechanism that fails in this scenario and what concretely repairs it.`,
        followUpSuggestion: 'Reply in 1–2 sentences with your diagnosis.',
      };
    }

    const ackPart =
      evaluation.matched.length > 0
        ? `You captured part of it (${evaluation.matched[0]}), `
        : `That misses the core causal mechanism here—`;
    const nudgeTail = missingFocus
      ? `look closer at what accounts for **${missingFocus.split(' ').slice(0, 5).join(' ')}** and try one more concise pass.`
      : `re-read the scenario and pin down which component actually changes the outcome.`;

    return {
      plan,
      quizResolved: false,
      message: `${ackPart}${nudgeTail}`,
      followUpSuggestion: 'Refine your answer in 1–2 sentences.',
    };
  }

  // Curiosity Detour (strictly concept-scoped, preserves hint rung, allows 1-click return)
  if (plan.mode === 'curiosity_detour') {
    const body = buildConceptCuriosityDetour(ctx, concept, primaryMisconception);
    return {
      plan,
      detourTitle: DEPTH_UNPACK_RE.test(ctx.learnerMessage)
        ? `Depth Unpack · ${resolveRequestedDepth(ctx)}`
        : 'Curiosity Detour',
      message: body,
      followUpSuggestion: 'Return to lesson',
    };
  }

  // Anti-spoiler boundary applies to EVERY non-solution coaching rung (including direct_coach Rung 2)
  const antiSpoilerLead =
    ANSWER_DEMAND_RE.test(ctx.learnerMessage) && !plan.allowFullSolution
      ? `I won't hand over the finished code yet—spotting the broken invariant yourself is what makes it stick. `
      : '';

  // Active Anti-Sycophancy: confront broken mental models asserted directly in chat
  if (!plan.allowFullSolution) {
    const directConfrontation = detectMisconceptionClaim(ctx.learnerMessage);
    if (directConfrontation) {
      return {
        plan,
        message: `${antiSpoilerLead}${directConfrontation}`,
        followUpSuggestion: 'Want to test that on a concrete edge case?',
      };
    }
  }

  // Rung 1 Conceptual Nudge
  if (plan.directive === 'conceptual_nudge') {
    const testHook = firstFailed
      ? `Look closely at the failing check \`${firstFailed}\`. `
      : `Pause on what just shifted in the live example. `;
    const counterHint = primaryMisconception
      ? `${primaryMisconception.whyTempting} Yet what concrete detail here disproves the idea that ${lowerFirst(stripTrailingPeriod(primaryMisconception.brokenModel))}?`
      : `Which single boundary condition is currently violated?`;

    return {
      plan,
      message: `${antiSpoilerLead}${testHook}${counterHint}`,
      followUpSuggestion: 'Need me to narrow it to the exact spot?',
    };
  }

  // Rung 2 Narrow Scope
  if (plan.directive === 'narrow_scope') {
    const focus = firstFailed
      ? `Isolate \`${firstFailed}\` first. `
      : `Focus on the single mechanism governing **${concept.title}**. `;
    const counter = primaryMisconception
      ? `Notice the counter-example: ${primaryMisconception.diagnosticCounterExample}`
      : `Check what happens at the boundary case before changing anything else.`;
    const question = firstFailed
      ? `Which single expression in your starter code breaks that invariant?`
      : `Which step in the pipeline breaks that invariant?`;

    return {
      plan,
      message: `${antiSpoilerLead}${focus}${counter} ${question}`,
      followUpSuggestion: 'Ask for a parallel mini-example',
    };
  }

  // Rung 3 Worked Parallel Analogy
  if (plan.directive === 'worked_parallel_analogy') {
    const bridge = concept.crossDomainBridges[0]?.bridgeNote;
    const bridgeLine = bridge ? `Parallel mechanism: ${bridge} ` : '';
    return {
      plan,
      message: `${antiSpoilerLead}${bridgeLine}Trace one tiny concrete input by hand before editing further—verify what enters, what gets transformed at the boundary, and what comes back. You are one step from the exact repair.`,
      followUpSuggestion: 'Show exact repair + fresh variant',
    };
  }

  // Rung 4 Direct Show + Mandatory Transfer Variant
  const codeBlock = referenceSnippet
    ? `\n\n\`\`\`python\n${referenceSnippet.trim()}\n\`\`\``
    : '';
  return {
    plan,
    message: `Here is the exact repair so we don't spin in circles: ${primaryMisconception?.diagnosticCounterExample ?? concept.title}.${codeBlock}`,
    transferPrompt:
      reviewSeed?.scenario ??
      `Now prove the invariant transferred: describe a different input scenario where this exact failure would re-emerge.`,
  };
}
