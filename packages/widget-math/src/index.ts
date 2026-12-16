export * from './expr';

// ---------- distribution ----------

/** Normalises non-negative weights to sum to 1. */
export function normalise(w: number[]): number[] {
  const s = w.reduce((a, b) => a + b, 0);
  if (!(s > 0)) throw new Error('weights must have a positive sum');
  return w.map((x) => x / s);
}

/**
 * Reshapes a probability distribution as if every logit were divided by T before softmax.
 * Dividing logits log(p) by T and re-normalising equals raising p to 1/T and re-normalising.
 */
export function applyTemperature(probabilities: number[], temperature: number): number[] {
  if (!(temperature > 0)) throw new Error('temperature must be above 0');
  return normalise(probabilities.map((p) => Math.pow(p, 1 / temperature)));
}

/** Softmax of raw scores at a temperature. */
export function softmax(scores: number[], temperature = 1): number[] {
  const z = scores.map((s) => s / temperature);
  const m = Math.max(...z);
  return normalise(z.map((x) => Math.exp(x - m)));
}

const order = (p: number[]) => p.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);

/** Keeps the k most likely tokens, zeroes the rest, re-normalises. Ties keep the earlier token. */
export function topK(probabilities: number[], k: number): number[] {
  const keep = new Set(order(probabilities).slice(0, Math.max(1, k)).map(([, i]) => i));
  return normalise(probabilities.map((p, i) => (keep.has(i) ? p : 0)));
}

/** Nucleus sampling: keeps the smallest set of most likely tokens whose total reaches p. */
export function topP(probabilities: number[], p: number): number[] {
  const keep = new Set<number>();
  let cum = 0;
  for (const [v, i] of order(probabilities)) {
    keep.add(i);
    cum += v;
    if (cum >= p - 1e-12) break;
  }
  return normalise(probabilities.map((v, i) => (keep.has(i) ? v : 0)));
}

/** The order the player applies controls in: temperature, then top-k, then top-p. */
export function shapeDistribution(
  probabilities: number[],
  opts: { temperature?: number; topk?: number; topp?: number } = {}
): number[] {
  let p = normalise(probabilities);
  if (opts.temperature !== undefined) p = applyTemperature(p, opts.temperature);
  if (opts.topk !== undefined) p = topK(p, opts.topk);
  if (opts.topp !== undefined) p = topP(p, opts.topp);
  return p;
}

/** Deterministic PRNG (mulberry32) so a seeded tally is reproducible in tests and checks. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sampleIndex(probabilities: number[], r: number): number {
  let c = 0;
  for (let i = 0; i < probabilities.length; i++) {
    c += probabilities[i]!;
    if (r < c) return i;
  }
  return probabilities.length - 1;
}

export function tally(probabilities: number[], draws: number, seed = 1): number[] {
  const next = rng(seed);
  const counts = probabilities.map(() => 0);
  for (let d = 0; d < draws; d++) counts[sampleIndex(probabilities, next())]!++;
  return counts;
}

/** Shannon entropy in bits. */
export function entropyBits(probabilities: number[]): number {
  return -probabilities.reduce((s, p) => (p > 0 ? s + p * Math.log2(p) : s), 0);
}

// ---------- tokenizer ----------

export const SPACE_MARK = '·';

/** Splits text into words; each space is attached to the start of the following word as `·`. */
export function preTokenize(text: string): string[] {
  const words: string[] = [];
  for (const m of text.matchAll(/ *[^ ]+| +$/g)) {
    const w = m[0];
    const lead = w.length - w.trimStart().length;
    words.push(SPACE_MARK.repeat(lead) + w.trimStart());
  }
  return words.filter((w) => w.length > 0);
}

/** Applies byte-pair merges in order, within each word, to characters (code points). */
export function applyMerges(text: string, merges: [string, string][]): string[] {
  const out: string[] = [];
  for (const word of preTokenize(text)) {
    let parts = Array.from(word);
    for (const [a, b] of merges) {
      if (parts.length < 2) break;
      const next: string[] = [];
      for (let i = 0; i < parts.length; i++) {
        if (i < parts.length - 1 && parts[i] === a && parts[i + 1] === b) {
          next.push(a + b);
          i++;
        } else {
          next.push(parts[i]!);
        }
      }
      parts = next;
    }
    out.push(...parts);
  }
  return out;
}

/** Learns `n` merges from a corpus the textbook way: repeatedly merge the most frequent adjacent pair. */
export function learnMerges(corpus: string, n: number): [string, string][] {
  let words = preTokenize(corpus).map((w) => Array.from(w));
  const merges: [string, string][] = [];
  for (let step = 0; step < n; step++) {
    const counts = new Map<string, number>();
    for (const w of words)
      for (let i = 0; i < w.length - 1; i++) {
        const key = `${w[i]}\u0000${w[i + 1]}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    let best: string | undefined;
    let bestCount = 1;
    for (const [k, c] of counts) if (c > bestCount || (c === bestCount && best !== undefined && k < best)) [best, bestCount] = [k, c];
    if (!best) break;
    const [a, b] = best.split('\u0000') as [string, string];
    merges.push([a, b]);
    words = words.map((w) => applyMergesToParts(w, a, b));
  }
  return merges;
}

function applyMergesToParts(parts: string[], a: string, b: string): string[] {
  const next: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (i < parts.length - 1 && parts[i] === a && parts[i + 1] === b) {
      next.push(a + b);
      i++;
    } else next.push(parts[i]!);
  }
  return next;
}

// ---------- vectors ----------

export function cosine(a: number[], b: number[]): number {
  let dot = 0,
    na = 0,
    nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    na += a[i]! ** 2;
    nb += b[i]! ** 2;
  }
  if (na === 0 || nb === 0) return 0;
  return dot / Math.sqrt(na * nb);
}

export function euclidean(a: number[], b: number[]): number {
  return Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]!) ** 2, 0));
}

/** Nearest points to a query: highest cosine similarity, or smallest Euclidean distance. */
export function nearest<P extends { x: number; y: number }>(
  points: P[],
  query: { x: number; y: number },
  k: number,
  metric: 'cosine' | 'euclidean'
): { point: P; score: number }[] {
  const scored = points.map((p) => ({
    point: p,
    score: metric === 'cosine' ? cosine([p.x, p.y], [query.x, query.y]) : euclidean([p.x, p.y], [query.x, query.y]),
  }));
  scored.sort((a, b) => (metric === 'cosine' ? b.score - a.score : a.score - b.score));
  return scored.slice(0, k);
}

// ---------- number formats (calculator and plot outputs) ----------

export function formatNumber(v: number, format: 'usd' | 'pct' | 'int' | 'ms' | 's' | 'gb' | 'num' | 'x'): string {
  if (!Number.isFinite(v)) return '—';
  const sig = (x: number) => (Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 1 ? x.toFixed(2) : x.toPrecision(2));
  switch (format) {
    case 'usd':
      return v >= 0.01 || v === 0 ? `$${v.toFixed(2)}` : `$${v.toPrecision(2)}`;
    case 'pct':
      return `${(v * 100).toFixed(v * 100 >= 10 ? 0 : 1)}%`;
    case 'int':
      return Math.round(v).toLocaleString('en-US');
    case 'ms':
      return `${Math.round(v)} ms`;
    case 's':
      return `${sig(v)} s`;
    case 'gb':
      return `${sig(v)} GB`;
    case 'x':
      return `${sig(v)}x`;
    case 'num':
      return sig(v);
  }
}
