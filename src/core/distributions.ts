import type { DistributionType } from './types';
import { randomNormal, randomGamma, type Rng } from './rng';

export interface ParamSpec {
  key: string;
  label: string;
  default: number;
}

export interface DistributionDef {
  type: DistributionType;
  label: string;
  params: ParamSpec[];
  sample: (params: Record<string, number>, rng: Rng) => number;
  validate: (params: Record<string, number>) => string | null; // null = ok
}

function gammaPair(rng: Rng, a: number, b: number): number {
  const x = randomGamma(rng, a);
  const y = randomGamma(rng, b);
  return x / (x + y); // Beta(a, b)
}

export const DISTRIBUTIONS: Record<DistributionType, DistributionDef> = {
  constant: {
    type: 'constant',
    label: 'Constant',
    params: [{ key: 'value', label: 'value', default: 0 }],
    sample: (p) => p.value,
    validate: () => null,
  },
  uniform: {
    type: 'uniform',
    label: 'Uniform',
    params: [
      { key: 'min', label: 'min', default: 0 },
      { key: 'max', label: 'max', default: 1 },
    ],
    sample: (p, rng) => p.min + (p.max - p.min) * rng(),
    validate: (p) => (p.min < p.max ? null : 'min must be less than max'),
  },
  normal: {
    type: 'normal',
    label: 'Normal',
    params: [
      { key: 'mean', label: 'mean', default: 0 },
      { key: 'sd', label: 'sd', default: 1 },
    ],
    sample: (p, rng) => p.mean + p.sd * randomNormal(rng),
    validate: (p) => (p.sd > 0 ? null : 'sd must be greater than 0'),
  },
  lognormal: {
    type: 'lognormal',
    label: 'Lognormal',
    params: [
      { key: 'mean', label: 'mean (of log)', default: 0 },
      { key: 'sd', label: 'sd (of log)', default: 1 },
    ],
    sample: (p, rng) => Math.exp(p.mean + p.sd * randomNormal(rng)),
    validate: (p) => (p.sd > 0 ? null : 'sd must be greater than 0'),
  },
  triangular: {
    type: 'triangular',
    label: 'Triangular',
    params: [
      { key: 'min', label: 'min', default: 0 },
      { key: 'mode', label: 'mode', default: 0.5 },
      { key: 'max', label: 'max', default: 1 },
    ],
    sample: (p, rng) => {
      const { min, mode, max } = p;
      const u = rng();
      const fc = (mode - min) / (max - min);
      if (u < fc) return min + Math.sqrt(u * (max - min) * (mode - min));
      return max - Math.sqrt((1 - u) * (max - min) * (max - mode));
    },
    validate: (p) =>
      p.min < p.max && p.mode >= p.min && p.mode <= p.max
        ? null
        : 'require min < max and min <= mode <= max',
  },
  pert: {
    type: 'pert',
    label: 'PERT',
    params: [
      { key: 'min', label: 'min', default: 0 },
      { key: 'mode', label: 'mode', default: 0.5 },
      { key: 'max', label: 'max', default: 1 },
    ],
    sample: (p, rng) => {
      const { min, mode, max } = p;
      const range = max - min;
      const alpha = 1 + (4 * (mode - min)) / range;
      const beta = 1 + (4 * (max - mode)) / range;
      return min + gammaPair(rng, alpha, beta) * range;
    },
    validate: (p) =>
      p.min < p.max && p.mode >= p.min && p.mode <= p.max
        ? null
        : 'require min < max and min <= mode <= max',
  },
  bernoulli: {
    type: 'bernoulli',
    label: 'Bernoulli',
    params: [{ key: 'p', label: 'p', default: 0.5 }],
    sample: (p, rng) => (rng() < p.p ? 1 : 0),
    validate: (p) => (p.p >= 0 && p.p <= 1 ? null : 'p must be between 0 and 1'),
  },
};

export function sampleDistribution(
  type: DistributionType,
  params: Record<string, number>,
  rng: Rng,
): number {
  return DISTRIBUTIONS[type].sample(params, rng);
}

export function validateParams(
  type: DistributionType,
  params: Record<string, number>,
): { ok: boolean; error?: string } {
  for (const spec of DISTRIBUTIONS[type].params) {
    const v = params[spec.key];
    if (typeof v !== 'number' || Number.isNaN(v) || !Number.isFinite(v)) {
      return { ok: false, error: `${spec.label} must be a number` };
    }
  }
  const err = DISTRIBUTIONS[type].validate(params);
  return err ? { ok: false, error: err } : { ok: true };
}
