import { describe, it, expect } from 'vitest';
import { runSimulation } from './engine';
import type { Model } from './types';

const baseModel: Model = {
  variables: [
    { id: '1', name: 'a', dist: 'uniform', params: { min: 0, max: 1 } },
    { id: '2', name: 'b', dist: 'uniform', params: { min: 0, max: 1 } },
  ],
  formula: 'a + b',
  trials: 10000,
  seed: 42,
};

describe('runSimulation', () => {
  it('returns one outcome per trial', () => {
    const res = runSimulation(baseModel);
    expect(res.outcomes).toHaveLength(10000);
  });

  it('keeps per-variable samples', () => {
    const res = runSimulation(baseModel);
    expect(res.samples.a).toHaveLength(10000);
    expect(res.samples.b).toHaveLength(10000);
  });

  it('is reproducible for the same seed', () => {
    const a = runSimulation(baseModel);
    const b = runSimulation(baseModel);
    expect(a.outcomes).toEqual(b.outcomes);
  });

  it('produces the analytically expected mean (sum of two U(0,1) ~ 1.0)', () => {
    const res = runSimulation(baseModel);
    const mean = res.outcomes.reduce((s, x) => s + x, 0) / res.outcomes.length;
    expect(mean).toBeCloseTo(1.0, 1);
  });

  it('throws on invalid formula', () => {
    expect(() => runSimulation({ ...baseModel, formula: 'a +' })).toThrow();
  });
});
