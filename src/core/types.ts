export type DistributionType =
  | 'constant'
  | 'uniform'
  | 'normal'
  | 'lognormal'
  | 'triangular'
  | 'pert'
  | 'bernoulli';

export interface Variable {
  id: string;
  name: string;
  dist: DistributionType;
  params: Record<string, number>;
}

export interface Model {
  variables: Variable[];
  formula: string;
  trials: number;
  seed: number;
}

export interface SummaryStats {
  mean: number;
  median: number;
  std: number;
  min: number;
  max: number;
  p5: number;
  p95: number;
}

export interface HistogramBin {
  x0: number;
  x1: number;
  count: number;
}

export interface SensitivityItem {
  variable: string;
  /** Pearson correlation of this input with the output, in [-1, 1]. */
  correlation: number;
}

export interface ConvergencePoint {
  trials: number;
  mean: number;
}

export interface RunResult {
  outcomes: number[];
  summary: SummaryStats;
  histogram: HistogramBin[];
  sensitivity: SensitivityItem[];
  convergence: ConvergencePoint[];
}
