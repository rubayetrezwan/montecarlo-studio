import { describe, it, expect } from 'vitest';
import { mulberry32 } from './rng';
import { sampleDistribution, validateParams, DISTRIBUTIONS } from './distributions';
import type { DistributionType } from './types';

function meanOf(type: DistributionType, params: Record<string, number>, n = 40000) {
  const r = mulberry32(2024);
  let sum = 0;
  for (let i = 0; i < n; i++) sum += sampleDistribution(type, params, r);
  return sum / n;
}

describe('sampleDistribution', () => {
  it('constant returns its value', () => {
    const r = mulberry32(1);
    expect(sampleDistribution('constant', { value: 7 }, r)).toBe(7);
  });

  it('uniform mean is near midpoint', () => {
    expect(meanOf('uniform', { min: 0, max: 10 })).toBeCloseTo(5, 0);
  });

  it('uniform stays within bounds', () => {
    const r = mulberry32(5);
    for (let i = 0; i < 1000; i++) {
      const x = sampleDistribution('uniform', { min: 2, max: 4 }, r);
      expect(x).toBeGreaterThanOrEqual(2);
      expect(x).toBeLessThanOrEqual(4);
    }
  });

  it('normal mean is near its mean param', () => {
    expect(meanOf('normal', { mean: 100, sd: 15 })).toBeCloseTo(100, 0);
  });

  it('triangular mean equals (min+mode+max)/3', () => {
    expect(meanOf('triangular', { min: 0, mode: 2, max: 10 })).toBeCloseTo(4, 0);
  });

  it('pert mean equals (min+4*mode+max)/6', () => {
    // (0 + 4*2 + 10) / 6 = 3
    expect(meanOf('pert', { min: 0, mode: 2, max: 10 })).toBeCloseTo(3, 0);
  });

  it('bernoulli mean is near p', () => {
    expect(meanOf('bernoulli', { p: 0.3 })).toBeCloseTo(0.3, 1);
  });

  it('lognormal samples are positive', () => {
    const r = mulberry32(8);
    for (let i = 0; i < 1000; i++) {
      expect(sampleDistribution('lognormal', { mean: 0, sd: 1 }, r)).toBeGreaterThan(0);
    }
  });
});

describe('validateParams', () => {
  it('accepts valid uniform params', () => {
    expect(validateParams('uniform', { min: 1, max: 2 }).ok).toBe(true);
  });

  it('rejects uniform with min >= max', () => {
    const res = validateParams('uniform', { min: 5, max: 5 });
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/min/i);
  });

  it('rejects normal with non-positive sd', () => {
    expect(validateParams('normal', { mean: 0, sd: 0 }).ok).toBe(false);
  });

  it('rejects triangular when mode is outside [min, max]', () => {
    expect(validateParams('triangular', { min: 0, mode: 20, max: 10 }).ok).toBe(false);
  });

  it('rejects bernoulli p outside [0, 1]', () => {
    expect(validateParams('bernoulli', { p: 1.5 }).ok).toBe(false);
  });

  it('exposes a param schema for every distribution type', () => {
    const types: DistributionType[] = [
      'constant', 'uniform', 'normal', 'lognormal', 'triangular', 'pert', 'bernoulli',
    ];
    for (const t of types) {
      expect(DISTRIBUTIONS[t]).toBeDefined();
      expect(DISTRIBUTIONS[t].params.length).toBeGreaterThan(0);
    }
  });
});
