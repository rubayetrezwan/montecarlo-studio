import type { Model } from './types';
import { mulberry32 } from './rng';
import { compile } from './expression';
import { DISTRIBUTIONS } from './distributions';

export interface EngineResult {
  outcomes: number[];
  samples: Record<string, number[]>;
}

export function runSimulation(model: Model): EngineResult {
  const rng = mulberry32(model.seed);
  const compiled = compile(model.formula);

  const n = model.trials;
  const outcomes = new Array<number>(n);
  const samples: Record<string, number[]> = {};
  for (const v of model.variables) samples[v.name] = new Array<number>(n);

  const scope: Record<string, number> = {};
  for (let i = 0; i < n; i++) {
    for (const v of model.variables) {
      const x = DISTRIBUTIONS[v.dist].sample(v.params, rng);
      scope[v.name] = x;
      samples[v.name][i] = x;
    }
    outcomes[i] = compiled.evaluate(scope);
  }

  return { outcomes, samples };
}
