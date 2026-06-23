import { describe, it, expect } from 'vitest';
import {
  summarize, percentile, histogram, probabilityAbove, sensitivity, convergence,
} from './statistics';

describe('percentile', () => {
  it('returns the median for the 50th percentile', () => {
    expect(percentile([1, 2, 3, 4, 5], 50)).toBe(3);
  });
  it('returns min and max at 0 and 100', () => {
    expect(percentile([5, 1, 3], 0)).toBe(1);
    expect(percentile([5, 1, 3], 100)).toBe(5);
  });
});

describe('summarize', () => {
  it('computes mean, median, min, max', () => {
    const s = summarize([0, 5, 10]);
    expect(s.mean).toBeCloseTo(5);
    expect(s.median).toBeCloseTo(5);
    expect(s.min).toBe(0);
    expect(s.max).toBe(10);
  });
  it('computes std dev', () => {
    const s = summarize([2, 4, 4, 4, 5, 5, 7, 9]);
    expect(s.std).toBeCloseTo(2, 1);
  });
});

describe('histogram', () => {
  it('produces the requested number of bins and total count', () => {
    const bins = histogram([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 5);
    expect(bins).toHaveLength(5);
    expect(bins.reduce((s, b) => s + b.count, 0)).toBe(10);
  });
});

describe('probabilityAbove', () => {
  it('computes the fraction strictly greater than threshold', () => {
    expect(probabilityAbove([1, 2, 3, 4], 2)).toBeCloseTo(0.5);
  });
});

describe('sensitivity', () => {
  it('ranks a strongly correlated input above an unrelated one', () => {
    const n = 2000;
    const driver: number[] = [];
    const noise: number[] = [];
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      const d = Math.sin(i);
      driver.push(d);
      noise.push(Math.cos(i * 7.3));
      out.push(d * 10);
    }
    const result = sensitivity({ driver, noise }, out);
    expect(result[0].variable).toBe('driver');
    expect(Math.abs(result[0].correlation)).toBeGreaterThan(Math.abs(result[1].correlation));
  });

  it('gives zero correlation for a constant input', () => {
    const out = [1, 2, 3, 4];
    const res = sensitivity({ c: [5, 5, 5, 5] }, out);
    expect(res[0].correlation).toBe(0);
  });
});

describe('convergence', () => {
  it('ends at the overall mean', () => {
    const out = Array.from({ length: 1000 }, (_, i) => i);
    const pts = convergence(out, 50);
    const overall = out.reduce((s, x) => s + x, 0) / out.length;
    expect(pts[pts.length - 1].mean).toBeCloseTo(overall);
    expect(pts[pts.length - 1].trials).toBe(1000);
  });
});
