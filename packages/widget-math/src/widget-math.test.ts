import { describe, it, expect } from 'vitest';
import {
  applyTemperature,
  applyMerges,
  cosine,
  entropyBits,
  evaluate,
  exprVariables,
  formatNumber,
  learnMerges,
  nearest,
  parseExpr,
  preTokenize,
  shapeDistribution,
  softmax,
  tally,
  topK,
  topP,
} from './index';

const P = [0.46, 0.3, 0.12, 0.08, 0.04];
const close = (a: number[], b: number[], d = 1e-9) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, -Math.log10(d)));

describe('expressions', () => {
  it('follows normal precedence, right-associative power, and unary minus below power', () => {
    expect(evaluate('1 + 2 * 3', {})).toBe(7);
    expect(evaluate('2 ^ 3 ^ 2', {})).toBe(512);
    expect(evaluate('-2 ^ 2', {})).toBe(-4);
    expect(evaluate('(1 + 2) * 3', {})).toBe(9);
    expect(evaluate('1.96 * sqrt(p * (1 - p) / x)', { p: 0.8, x: 100 })).toBeCloseTo(0.0784, 10);
    expect(evaluate('max(1, 5, 3) + min(2, 4) + log(exp(2)) + log2(8)', {})).toBe(12);
    expect(evaluate('inTok * price / 1000000', { inTok: 2000, price: 3 })).toBeCloseTo(0.006, 12);
  });

  it('rejects anything outside the grammar', () => {
    for (const bad of ['alert(1)', 'a.b', 'x[0]', '1 +', 'sqrt 4', 'pow(2,3)', '"s"', 'abs(1,2)', 'x = 2']) {
      expect(() => parseExpr(bad), bad).toThrow();
    }
  });

  it('lists the inputs an expression reads', () => {
    expect([...exprVariables(parseExpr('a * b + max(c, 1)'))].sort()).toEqual(['a', 'b', 'c']);
  });
});

describe('distribution', () => {
  it('temperature 1 changes nothing, and the order never changes', () => {
    close(applyTemperature(P, 1), P);
    for (const t of [0.1, 0.5, 1.5, 2]) {
      const q = applyTemperature(P, t);
      expect(q.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
      for (let i = 1; i < q.length; i++) expect(q[i - 1]!).toBeGreaterThan(q[i]!);
    }
  });

  it('low temperature sharpens, high temperature flattens (entropy moves the right way)', () => {
    expect(applyTemperature(P, 0.1)[0]!).toBeGreaterThan(0.98);
    expect(entropyBits(applyTemperature(P, 0.5))).toBeLessThan(entropyBits(P));
    expect(entropyBits(applyTemperature(P, 2))).toBeGreaterThan(entropyBits(P));
  });

  it('matches softmax of log-probabilities divided by T', () => {
    close(applyTemperature(P, 0.7), softmax(P.map(Math.log), 0.7), 1e-12);
  });

  it('top-k and top-p keep the right tokens', () => {
    close(topK(P, 2), [0.46 / 0.76, 0.3 / 0.76, 0, 0, 0]);
    // 0.46 + 0.30 = 0.76 < 0.8, so the third token is needed to reach 0.8
    close(topP(P, 0.8), [0.46 / 0.88, 0.3 / 0.88, 0.12 / 0.88, 0, 0]);
    close(topP(P, 0.76), [0.46 / 0.76, 0.3 / 0.76, 0, 0, 0]);
    close(topP(P, 1), P);
    close(shapeDistribution(P, { temperature: 1, topk: 5, topp: 1 }), P);
  });

  it('seeded tallies are reproducible and track the probabilities', () => {
    const a = tally(P, 10000, 7);
    expect(tally(P, 10000, 7)).toEqual(a);
    expect(a.reduce((x, y) => x + y, 0)).toBe(10000);
    expect(a[0]! / 10000).toBeGreaterThan(0.44);
    expect(a[0]! / 10000).toBeLessThan(0.48);
  });
});

describe('tokenizer', () => {
  it('attaches each space to the following word', () => {
    expect(preTokenize('the weather')).toEqual(['the', '·weather']);
    expect(preTokenize('a  b')).toEqual(['a', '··b']);
  });

  it('applies merges in order within words, on code points', () => {
    const merges: [string, string][] = [
      ['t', 'h'],
      ['th', 'e'],
      ['e', 'r'],
      ['·', 'w'],
    ];
    // order matters: th, then th+e fires before e+r gets a chance in "weather"
    expect(applyMerges('the weather', merges)).toEqual(['the', '·w', 'e', 'a', 'the', 'r']);
    expect(applyMerges('🙂ok', [])).toEqual(['🙂', 'o', 'k']);
  });

  it('learns the most frequent pair first', () => {
    const m = learnMerges('low low low lower newest widest', 2);
    expect(m[0]).toEqual(['l', 'o']);
    expect(m[1]).toEqual(['lo', 'w']);
  });
});

describe('vectors and formats', () => {
  it('cosine and nearest', () => {
    expect(cosine([1, 0], [0, 1])).toBeCloseTo(0, 12);
    expect(cosine([1, 1], [2, 2])).toBeCloseTo(1, 12);
    const pts = [
      { label: 'a', x: 1, y: 0 },
      { label: 'b', x: 0, y: 1 },
      { label: 'c', x: 0.9, y: 0.1 },
    ];
    expect(nearest(pts, { x: 1, y: 0.05 }, 2, 'cosine').map((r) => r.point.label)).toEqual(['a', 'c']);
    expect(nearest(pts, { x: 0.1, y: 0.9 }, 1, 'euclidean')[0]!.point.label).toBe('b');
  });

  it('formats outputs', () => {
    expect(formatNumber(0.006, 'usd')).toBe('$0.0060');
    expect(formatNumber(12.5, 'usd')).toBe('$12.50');
    expect(formatNumber(0.0784, 'pct')).toBe('7.8%');
    expect(formatNumber(1234.4, 'int')).toBe('1,234');
    expect(formatNumber(3.2, 'x')).toBe('3.20x');
  });
});
