import type { Model, RunResult } from './types';
import { runSimulation } from './engine';
import { summarize, histogram, sensitivity, convergence } from './statistics';

export interface ResultOptions {
  bins: number;
  convergencePoints: number;
}

export function computeRunResult(model: Model, opts: ResultOptions): RunResult {
  const { outcomes, samples } = runSimulation(model);
  return {
    outcomes,
    summary: summarize(outcomes),
    histogram: histogram(outcomes, opts.bins),
    sensitivity: sensitivity(samples, outcomes),
    convergence: convergence(outcomes, opts.convergencePoints),
  };
}
