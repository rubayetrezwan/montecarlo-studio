import { describe, it, expect } from 'vitest';
import { computeRunResult } from './runResult';
import type { Model } from './types';

const model: Model = {
  variables: [
    { id: '1', name: 'a', dist: 'normal', params: { mean: 10, sd: 2 } },
    { id: '2', name: 'b', dist: 'uniform', params: { min: 0, max: 4 } },
  ],
  formula: 'a + b',
  trials: 20000,
  seed: 7,
};

describe('computeRunResult', () => {
  it('assembles a full RunResult', () => {
    const res = computeRunResult(model, { bins: 30, convergencePoints: 100 });
    expect(res.outcomes).toHaveLength(20000);
    expect(res.histogram).toHaveLength(30);
    expect(res.summary.mean).toBeCloseTo(12, 0); // 10 + 2
    expect(res.sensitivity).toHaveLength(2);
    expect(res.convergence.length).toBeGreaterThan(0);
  });
});
