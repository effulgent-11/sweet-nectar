import type { Widget } from '@nectar/schema';
import {
  applyMerges,
  evalExpr,
  exprVariables,
  formatNumber,
  nearest,
  parseExpr,
  shapeDistribution,
  type Expr,
} from '@nectar/widget-math';
import { err, warn, type Finding } from './findings';

export interface WidgetCheck {
  findings: Finding[];
  /**
   * Numbers the reader will see when operating the widget, computed with the same maths as the
   * player. The claim auditor compares the chapter's prose against these.
   */
  facts: string[];
}

const pct = (p: number) => `${(p * 100).toFixed(1)}%`;

function checkSlider(at: string, i: { id: string; min: number; max: number; step: number; value: number }, out: Finding[]) {
  if (!(i.min < i.max)) out.push(err('WIDGET_RANGE', at, `input "${i.id}" has min ${i.min} not below max ${i.max}`));
  if (i.value < i.min || i.value > i.max) out.push(err('WIDGET_RANGE', at, `input "${i.id}" starts at ${i.value}, outside ${i.min}..${i.max}`));
  if (i.step > i.max - i.min) out.push(err('WIDGET_RANGE', at, `input "${i.id}" step ${i.step} is larger than its range`));
}

function compile(at: string, src: string, allowed: Set<string>, out: Finding[]): Expr | null {
  try {
    const e = parseExpr(src);
    const unknown = [...exprVariables(e)].filter((v) => !allowed.has(v));
    if (unknown.length) {
      out.push(err('WIDGET_EXPR_UNKNOWN_INPUT', at, `"${src}" reads ${unknown.map((u) => `"${u}"`).join(', ')}, which no input defines`));
      return null;
    }
    return e;
  } catch (e) {
    out.push(err('WIDGET_EXPR_INVALID', at, `"${src}" is not a valid expression: ${(e as Error).message}`));
    return null;
  }
}

/** Every slider at min, default and max, one at a time, others at default. */
function corners(inputs: { id: string; min: number; max: number; value: number }[]): Record<string, number>[] {
  const base = Object.fromEntries(inputs.map((i) => [i.id, i.value]));
  const out = [base];
  for (const i of inputs) out.push({ ...base, [i.id]: i.min }, { ...base, [i.id]: i.max });
  return out;
}

/** Checks one widget's data and computes the facts it will display. */
export function checkWidget(w: Widget, at: string): WidgetCheck {
  const f: Finding[] = [];
  const facts: string[] = [];

  switch (w.kind) {
    case 'distribution': {
      if (w.tokens.length !== w.probabilities.length) {
        f.push(err('WIDGET_DISTRIBUTION_LENGTH', at, `${w.tokens.length} tokens but ${w.probabilities.length} probabilities`));
        break;
      }
      const sum = w.probabilities.reduce((a, b) => a + b, 0);
      if (Math.abs(sum - 1) > 0.011) f.push(err('WIDGET_DISTRIBUTION_SUM', at, `probabilities sum to ${sum.toFixed(3)}, not 1`));
      if (new Set(w.tokens).size !== w.tokens.length) f.push(err('WIDGET_DUPLICATE', at, 'the same token appears twice'));
      if (w.start?.topk !== undefined && w.start.topk > w.tokens.length) f.push(err('WIDGET_RANGE', at, `start topk ${w.start.topk} exceeds ${w.tokens.length} tokens`));
      if (f.length) break;
      const show = (label: string, p: number[]) =>
        facts.push(`${label}: ${w.tokens.map((t, i) => `${t} ${pct(p[i]!)}`).join(', ')}`);
      show(`Figure as given (prompt "${w.prompt}")`, shapeDistribution(w.probabilities));
      if (w.controls.includes('temperature'))
        for (const t of [0.1, 0.2, 0.5, 1.5, 2]) show(`At temperature ${t}`, shapeDistribution(w.probabilities, { temperature: t }));
      if (w.controls.includes('topk')) for (let k = 1; k < w.tokens.length; k++) show(`With top-k ${k}`, shapeDistribution(w.probabilities, { topk: k }));
      if (w.controls.includes('topp')) for (const p of [0.5, 0.75, 0.9]) show(`With top-p ${p}`, shapeDistribution(w.probabilities, { topp: p }));
      if (w.start) show(`At the figure's starting settings ${JSON.stringify(w.start)}`, shapeDistribution(w.probabilities, w.start));
      break;
    }
    case 'tokenizer': {
      const seen = new Set<string>();
      w.merges.forEach(([a, b], i) => {
        const key = `${a} ${b}`;
        if (seen.has(key)) f.push(warn('WIDGET_TOKENIZER_DUPLICATE_MERGE', at, `merge ${i} (${a} + ${b}) repeats an earlier merge`));
        seen.add(key);
      });
      for (const s of [w.start, ...w.samples]) {
        const toks = applyMerges(s, w.merges);
        const cost = w.pricePerMillion ? `, cost ${formatNumber((toks.length * w.pricePerMillion) / 1e6, 'usd')}` : '';
        facts.push(`"${s}" becomes ${toks.length} tokens: ${toks.map((t) => `[${t}]`).join(' ')}${cost}`);
      }
      // A merge that never fires on any sample still teaches nothing the reader can see.
      const all = [w.start, ...w.samples].join(' ');
      const used = w.merges.filter((_, i) => {
        const without = applyMerges(all, w.merges.slice(0, i)).length;
        const withIt = applyMerges(all, w.merges.slice(0, i + 1)).length;
        return withIt < without;
      }).length;
      if (used < w.merges.length) f.push(warn('WIDGET_TOKENIZER_DEAD_MERGE', at, `${w.merges.length - used} merge(s) never fire on the start text or samples`));
      break;
    }
    case 'classify': {
      const ids = new Set(w.buckets.map((b) => b.id));
      w.items.forEach((it, i) => {
        if (!ids.has(it.bucket)) f.push(err('WIDGET_CLASSIFY_BUCKET', `${at}.items[${i}]`, `bucket "${it.bucket}" is not defined`));
      });
      for (const b of w.buckets) if (!w.items.some((i) => i.bucket === b.id)) f.push(warn('WIDGET_CLASSIFY_EMPTY', at, `bucket "${b.label}" has no items`));
      facts.push(...w.items.map((i) => `"${i.text}" belongs in ${w.buckets.find((b) => b.id === i.bucket)?.label ?? i.bucket}`));
      break;
    }
    case 'order': {
      if (new Set(w.items).size !== w.items.length) f.push(err('WIDGET_DUPLICATE', at, 'two steps have the same text, so the order is ambiguous'));
      facts.push(`Correct order: ${w.items.join(' → ')}`);
      break;
    }
    case 'stepper': {
      const n = w.nodes?.length ?? 0;
      w.steps.forEach((s, i) => {
        for (const a of s.active ?? [])
          if (a >= n) f.push(err('WIDGET_STEPPER_NODE', `${at}.steps[${i}]`, `lights node ${a}, but there are ${n} nodes`));
      });
      break;
    }
    case 'compare':
      break;
    case 'calculator': {
      w.inputs.forEach((i) => checkSlider(at, i, f));
      const ids = new Set(w.inputs.map((i) => i.id));
      for (const o of w.outputs) {
        const e = compile(`${at}.outputs`, o.expr, ids, f);
        if (!e) continue;
        for (const vars of corners(w.inputs)) {
          const v = evalExpr(e, vars);
          if (!Number.isFinite(v)) {
            f.push(err('WIDGET_EXPR_NOT_FINITE', at, `"${o.label}" is ${v} when ${JSON.stringify(vars)}`));
            break;
          }
        }
        const v0 = evalExpr(e, corners(w.inputs)[0]!);
        facts.push(`${o.label} at the starting inputs ${JSON.stringify(corners(w.inputs)[0])}: ${formatNumber(v0, o.format)}`);
      }
      break;
    }
    case 'plot': {
      w.inputs.forEach((i) => checkSlider(at, i, f));
      if (!(w.x.min < w.x.max)) f.push(err('WIDGET_RANGE', at, 'x min is not below x max'));
      if (!(w.y.min < w.y.max)) f.push(err('WIDGET_RANGE', at, 'y min is not below y max'));
      if (w.marker && (w.marker.x < w.x.min || w.marker.x > w.x.max)) f.push(err('WIDGET_RANGE', at, 'the marker is outside the x range'));
      const ids = new Set(['x', ...w.inputs.map((i) => i.id)]);
      for (const s of w.series) {
        const e = compile(`${at}.series`, s.expr, ids, f);
        if (!e) continue;
        let inView = 0;
        const N = 40;
        for (let k = 0; k <= N; k++) {
          const x = w.x.min + ((w.x.max - w.x.min) * k) / N;
          const v = evalExpr(e, { ...corners(w.inputs)[0], x });
          if (!Number.isFinite(v)) {
            f.push(err('WIDGET_EXPR_NOT_FINITE', at, `"${s.label}" is ${v} at x = ${x}`));
            break;
          }
          if (v >= w.y.min && v <= w.y.max) inView++;
        }
        if (inView < (N + 1) / 2) f.push(warn('WIDGET_PLOT_OFF_SCALE', at, `"${s.label}" is outside the y range for most of the plot at the starting inputs`));
        const at3 = [w.x.min, w.marker?.x ?? (w.x.min + w.x.max) / 2, w.x.max].map((x) => {
          const v = evalExpr(e, { ...corners(w.inputs)[0], x });
          return `x=${x}: ${w.y.format ? formatNumber(v, w.y.format) : v.toPrecision(3)}`;
        });
        facts.push(`${s.label} at the starting inputs, ${at3.join('; ')}`);
      }
      break;
    }
    case 'scatter2d': {
      if (w.k > w.points.length) f.push(err('WIDGET_RANGE', at, `k = ${w.k} but only ${w.points.length} points`));
      if (w.metric === 'cosine' && w.points.some((p) => p.x === 0 && p.y === 0)) f.push(err('WIDGET_SCATTER_ZERO', at, 'a point at the origin has no direction, so cosine similarity is undefined'));
      const near = nearest(w.points, w.query, Math.min(w.k, w.points.length), w.metric);
      facts.push(
        `Nearest to "${w.query.label}" by ${w.metric}: ${near.map((n) => `${n.point.label} (${n.score.toFixed(3)})`).join(', ')}`
      );
      break;
    }
  }
  return { findings: f, facts };
}
