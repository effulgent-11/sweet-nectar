import { describe, it, expect } from 'vitest';
import { computeVectorMetrics } from './SemanticVectorExplorer';
import { rankCorpus } from './EmbeddingNeighborhoodCanvas';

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
});
