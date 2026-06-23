import type { Model, Variable, DistributionType } from '../core/types';
import { DISTRIBUTIONS } from '../core/distributions';

let idCounter = 0;
export function newId(): string {
  idCounter += 1;
  return `v${idCounter}_${Date.now().toString(36)}`;
}

export function defaultParamsFor(type: DistributionType): Record<string, number> {
  const params: Record<string, number> = {};
  for (const spec of DISTRIBUTIONS[type].params) params[spec.key] = spec.default;
  return params;
}

export function newVariable(name: string, type: DistributionType = 'normal'): Variable {
  return { id: newId(), name, dist: type, params: defaultParamsFor(type) };
}

export const TRIAL_OPTIONS = [1000, 10000, 100000] as const;

export function defaultModel(): Model {
  return {
    variables: [
      { id: newId(), name: 'revenue', dist: 'normal', params: { mean: 100, sd: 20 } },
      { id: newId(), name: 'cost', dist: 'triangular', params: { min: 40, mode: 55, max: 80 } },
    ],
    formula: 'revenue - cost',
    trials: 10000,
    seed: 42,
  };
}
