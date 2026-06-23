import type { SummaryStats, HistogramBin, SensitivityItem, ConvergencePoint } from './types';

export function percentile(values: number[], p: number): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  if (p <= 0) return sorted[0];
  if (p >= 100) return sorted[sorted.length - 1];
  const rank = (p / 100) * (sorted.length - 1);
  const low = Math.floor(rank);
  const high = Math.ceil(rank);
  if (low === high) return sorted[low];
  return sorted[low] + (sorted[high] - sorted[low]) * (rank - low);
}

export function summarize(values: number[]): SummaryStats {
  const n = values.length;
  let sum = 0;
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    sum += v;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const mean = sum / n;
  let sq = 0;
  for (const v of values) sq += (v - mean) * (v - mean);
  const std = Math.sqrt(sq / n);
  return {
    mean,
    median: percentile(values, 50),
    std,
    min,
    max,
    p5: percentile(values, 5),
    p95: percentile(values, 95),
  };
}

export function histogram(values: number[], binCount: number): HistogramBin[] {
  if (values.length === 0) return [];
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (min === max) {
    return [{ x0: min, x1: max, count: values.length }];
  }
  const width = (max - min) / binCount;
  const bins: HistogramBin[] = Array.from({ length: binCount }, (_, i) => ({
    x0: min + i * width,
    x1: min + (i + 1) * width,
    count: 0,
  }));
  for (const v of values) {
    let idx = Math.floor((v - min) / width);
    if (idx >= binCount) idx = binCount - 1;
    if (idx < 0) idx = 0;
    bins[idx].count++;
  }
  return bins;
}

export function probabilityAbove(values: number[], threshold: number): number {
  let count = 0;
  for (const v of values) if (v > threshold) count++;
  return count / values.length;
}

function pearson(xs: number[], ys: number[]): number {
  const n = xs.length;
  let sx = 0, sy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; }
  const mx = sx / n, my = sy / n;
  let cov = 0, vx = 0, vy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    cov += dx * dy;
    vx += dx * dx;
    vy += dy * dy;
  }
  if (vx === 0 || vy === 0) return 0;
  return cov / Math.sqrt(vx * vy);
}

export function sensitivity(
  samples: Record<string, number[]>,
  outcomes: number[],
): SensitivityItem[] {
  const items = Object.entries(samples).map(([variable, xs]) => ({
    variable,
    correlation: pearson(xs, outcomes),
  }));
  items.sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));
  return items;
}

export function convergence(outcomes: number[], points: number): ConvergencePoint[] {
  const n = outcomes.length;
  if (n === 0) return [];
  const step = Math.max(1, Math.floor(n / points));
  const result: ConvergencePoint[] = [];
  let runningSum = 0;
  for (let i = 0; i < n; i++) {
    runningSum += outcomes[i];
    if ((i + 1) % step === 0 || i === n - 1) {
      result.push({ trials: i + 1, mean: runningSum / (i + 1) });
    }
  }
  return result;
}
