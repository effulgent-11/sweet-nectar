import { describe, it, expect } from 'vitest';
import { computeVectorMetrics } from './SemanticVectorExplorer';
import { rankCorpus } from './EmbeddingNeighborhoodCanvas';
import { computeSoftmaxProbs } from './AiSystemMapAndStepper';
import { splitSubwordTokens } from './BpeTokenizerExplorer';

describe('@nectar/visuals — Real Mathematical Computation Proof', () => {
  it('computes exact cosine invariance to vector scaling while Euclidean distance changes', () => {
    const scaled = computeVectorMetrics(30, 0.95, 30, 0.32);
    expect(scaled.cosine).toBeCloseTo(1.0, 5);
    expect(scaled.thetaDeg).toBeCloseTo(0, 4);
    expect(scaled.euclidean).toBeCloseTo(0.63, 2);

    const ortho = computeVectorMetrics(0, 1, 90, 1);
    expect(ortho.cosine).toBeCloseTo(0, 5);
    expect(ortho.thetaDeg).toBeCloseTo(90, 4);
  });

  it('proves ERR_409 loses to ERR_500 in pure dense proximity at query centroid (63,31) yet wins Rank #1 under Hybrid RRF', () => {
    const dense = rankCorpus(63, 31, ['err_409', 'idempotency', 'conflict'], 'dense');
    expect(dense[0]?.doc.id).toBe('err_500');

    const hybrid = rankCorpus(63, 31, ['err_409', 'idempotency', 'conflict'], 'rrf');
    expect(hybrid[0]?.doc.id).toBe('err_409');
  });

  it('computes stable temperature-scaled softmax, empty-array safety, and exact single-winner greedy argmax at T = 0', () => {
    expect(computeSoftmaxProbs([], 1.0)).toEqual([]);
    expect(computeSoftmaxProbs([], 0.0)).toEqual([]);

    const greedy = computeSoftmaxProbs([2.0, 6.2, 1.9], 0.0);
    expect(greedy).toEqual([0, 1, 0]);

    const tiedGreedy = computeSoftmaxProbs([4.0, 4.0, 1.0], 0.0);
    expect(tiedGreedy).toEqual([1, 0, 0]);
    expect(tiedGreedy.reduce((a, b) => a + b, 0)).toBeCloseTo(1.0, 6);

    const tinyT = computeSoftmaxProbs([1000.0, 999.0], 1e-308);
    expect(tinyT).toEqual([1, 0]);

    const lowT = computeSoftmaxProbs([4.0, 2.0, 1.0], 0.5);
    const highT = computeSoftmaxProbs([4.0, 2.0, 1.0], 2.0);
    expect(lowT.reduce((a, b) => a + b, 0)).toBeCloseTo(1.0, 6);
    expect(highT.reduce((a, b) => a + b, 0)).toBeCloseTo(1.0, 6);
    expect(lowT[0]!).toBeGreaterThan(0.95);
    expect(highT[0]!).toBeLessThan(0.75);
  });

  it('splits strawberry into subword tokens str | aw | berry and expands JSON tokens beyond word count', () => {
    const straw = splitSubwordTokens('strawberry');
    expect(straw.map((t) => t.piece)).toEqual(['str', 'aw', 'berry']);

    const json = splitSubwordTokens('{"refund_days": 30, "status": "ok"}');
    expect(json.length).toBeGreaterThan(8);
  });
});

