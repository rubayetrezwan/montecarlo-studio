import { describe, it, expect } from 'vitest';
import { mulberry32, randomNormal, randomGamma } from './rng';

describe('mulberry32', () => {
  it('is deterministic for a given seed', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seqA = [a(), a(), a()];
    const seqB = [b(), b(), b()];
    expect(seqA).toEqual(seqB);
  });

  it('produces values in [0, 1)', () => {
    const r = mulberry32(7);
    for (let i = 0; i < 1000; i++) {
      const x = r();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it('different seeds give different sequences', () => {
    expect(mulberry32(1)()).not.toEqual(mulberry32(2)());
  });
});

describe('randomNormal', () => {
  it('has approximately mean 0 and sd 1 over many samples', () => {
    const r = mulberry32(123);
    let sum = 0;
    let sumSq = 0;
    const n = 50000;
    for (let i = 0; i < n; i++) {
      const x = randomNormal(r);
      sum += x;
      sumSq += x * x;
    }
    const mean = sum / n;
    const variance = sumSq / n - mean * mean;
    expect(Math.abs(mean)).toBeLessThan(0.03);
    expect(Math.abs(Math.sqrt(variance) - 1)).toBeLessThan(0.03);
  });
});

describe('randomGamma', () => {
  it('has approximately mean = shape for shape >= 1', () => {
    const r = mulberry32(99);
    const shape = 5;
    const n = 50000;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += randomGamma(r, shape);
    expect(Math.abs(sum / n - shape)).toBeLessThan(0.1);
  });

  it('handles shape < 1', () => {
    const r = mulberry32(11);
    const shape = 0.5;
    const n = 50000;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += randomGamma(r, shape);
    expect(Math.abs(sum / n - shape)).toBeLessThan(0.1);
  });
});
