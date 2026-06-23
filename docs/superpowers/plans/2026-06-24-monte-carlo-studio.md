# MonteCarlo Studio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a browser-only, general-purpose Monte Carlo simulator where a user defines uncertain input variables, writes an output formula, runs up to 100k trials in a Web Worker, and explores the results (histogram, probability query, sensitivity, convergence).

**Architecture:** A pure, fully-tested computation core (`src/core`) with no DOM/React dependencies, wrapped by a Web Worker so heavy runs never block the UI. React + TypeScript UI (`src/ui`) drives the worker through a typed promise client and renders results with Recharts plus a custom SVG tornado chart. Scenario state lives in the URL so configurations are shareable with no backend.

**Tech Stack:** React 18, TypeScript, Vite, Tailwind CSS v4, Recharts, Vitest + @testing-library/react.

---

## File Structure

```
src/
  core/
    types.ts            # shared TS types (Variable, Model, RunResult, ...)
    rng.ts              # seedable RNG + normal/gamma helpers
    distributions.ts    # distribution registry: sample + validate per type
    expression.ts       # safe formula tokenizer/parser/compiler (no eval)
    engine.ts           # runSimulation(model) -> outcomes + per-variable samples
    statistics.ts       # summary, histogram, probability, sensitivity, convergence
    *.test.ts           # unit tests colocated with each module
  worker/
    simulation.worker.ts  # worker entry; runs engine + statistics
    workerClient.ts       # typed Promise wrapper around the worker
  state/
    scenario.ts         # default scenario + helpers (add/remove/update variable)
    presets.ts          # example scenarios
    urlState.ts         # encode/decode scenario <-> URL hash
    urlState.test.ts
  ui/
    App.tsx             # composes everything, owns scenario + result state
    TopBar.tsx          # title, examples menu, trials selector, Run button
    ModelPanel.tsx      # variables list + add button + formula input
    VariableCard.tsx    # single variable editor
    FormulaInput.tsx    # formula textbox with live validation
    ResultsPanel.tsx    # stat cards + tabbed charts
    StatCards.tsx       # mean/median/std/p5/p95 cards
    HistogramChart.tsx  # histogram + draggable probability threshold
    SensitivityChart.tsx# SVG tornado chart
    ConvergenceChart.tsx# running-mean line chart
  main.tsx              # React entry
  index.css             # Tailwind import + base styles
```

---

## Task 1: Scaffold the Vite + React + TS project

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts`, `src/test/setup.ts`

> The directory already contains `docs/`, `.git/`, `.gitignore`, and `.superpowers/`,
> so we scaffold the files explicitly rather than via `npm create vite` (which
> prompts interactively on a non-empty directory and would hang an automated run).

- [ ] **Step 1: Write `package.json`**

Create `package.json`:
```json
{
  "name": "montecarlo-studio",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "recharts": "^2.12.7"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.4.8",
    "@testing-library/react": "^16.0.1",
    "@testing-library/user-event": "^14.5.2",
    "@tailwindcss/vite": "^4.0.0",
    "@types/react": "^18.3.5",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "jsdom": "^25.0.0",
    "tailwindcss": "^4.0.0",
    "typescript": "^5.5.4",
    "vite": "^5.4.2",
    "vitest": "^2.0.5"
  }
}
```

- [ ] **Step 2: Write the TypeScript configs**

Create `tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable", "WebWorker"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "types": ["vite/client", "vitest/globals", "@testing-library/jest-dom"]
  },
  "include": ["src"]
}
```

> Note: a single `tsconfig.json` (no project references) keeps `tsc -b` simple and
> includes the `WebWorker` lib needed by `simulation.worker.ts`.

- [ ] **Step 3: Write `index.html`, entry, env, and setup files**

Create `index.html`:
```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>MonteCarlo Studio</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Create `src/main.tsx`:
```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

Create `src/vite-env.d.ts`:
```ts
/// <reference types="vite/client" />
```

Create `src/test/setup.ts`:
```ts
import '@testing-library/jest-dom';
```

- [ ] **Step 4: Install dependencies**

```bash
npm install
```
Expected: `node_modules/` populated, no peer-dependency errors that abort the install.

- [ ] **Step 5: Configure Vite for Tailwind v4 + Vitest**

Create `vite.config.ts`:
```ts
/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
```

- [ ] **Step 6: Create the Tailwind stylesheet**

Create `src/index.css`:
```css
@import "tailwindcss";

:root {
  color-scheme: light;
}

html, body, #root {
  height: 100%;
}

body {
  margin: 0;
  background: #f1f5f9;
  color: #0f172a;
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
}
```

- [ ] **Step 7: Create a placeholder App**

Create `src/App.tsx`:
```tsx
export default function App() {
  return <div className="p-6 text-slate-900">MonteCarlo Studio</div>;
}
```

- [ ] **Step 8: Verify the app builds**

Run:
```bash
npm run build
```
Expected: build succeeds, `dist/` produced, no TypeScript errors.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite + React + TS + Tailwind + Vitest"
```

---

## Task 2: Shared types

**Files:**
- Create: `src/core/types.ts`

- [ ] **Step 1: Write the types module**

Create `src/core/types.ts`:
```ts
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
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/core/types.ts
git commit -m "feat(core): add shared simulation types"
```

---

## Task 3: Seedable RNG

**Files:**
- Create: `src/core/rng.ts`, `src/core/rng.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/core/rng.test.ts`:
```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- rng`
Expected: FAIL — cannot find module `./rng`.

- [ ] **Step 3: Implement the RNG module**

Create `src/core/rng.ts`:
```ts
export type Rng = () => number;

/** Fast, deterministic PRNG. Returns values in [0, 1). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal via Box-Muller. */
export function randomNormal(rng: Rng): number {
  let u1 = rng();
  const u2 = rng();
  if (u1 < 1e-12) u1 = 1e-12; // avoid log(0)
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/** Gamma(shape, scale=1) via Marsaglia-Tsang. */
export function randomGamma(rng: Rng, shape: number): number {
  if (shape < 1) {
    // Boost: Gamma(shape) = Gamma(shape + 1) * U^(1/shape)
    const u = rng();
    return randomGamma(rng, shape + 1) * Math.pow(u < 1e-12 ? 1e-12 : u, 1 / shape);
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  // eslint-disable-next-line no-constant-condition
  while (true) {
    let x: number;
    let v: number;
    do {
      x = randomNormal(rng);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = rng();
    if (u < 1 - 0.0331 * x * x * x * x) return d * v;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- rng`
Expected: PASS (all 6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/core/rng.ts src/core/rng.test.ts
git commit -m "feat(core): seedable RNG with normal and gamma samplers"
```

---

## Task 4: Distribution registry

**Files:**
- Create: `src/core/distributions.ts`, `src/core/distributions.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/core/distributions.test.ts`:
```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- distributions`
Expected: FAIL — cannot find module `./distributions`.

- [ ] **Step 3: Implement the distributions module**

Create `src/core/distributions.ts`:
```ts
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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- distributions`
Expected: PASS (all tests).

- [ ] **Step 5: Commit**

```bash
git add src/core/distributions.ts src/core/distributions.test.ts
git commit -m "feat(core): distribution registry with samplers and validation"
```

---

## Task 5: Safe expression compiler

**Files:**
- Create: `src/core/expression.ts`, `src/core/expression.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/core/expression.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { compile, ExpressionError } from './expression';

describe('compile + evaluate', () => {
  it('evaluates arithmetic with precedence', () => {
    expect(compile('2 + 3 * 4').evaluate({})).toBe(14);
  });

  it('respects parentheses', () => {
    expect(compile('(2 + 3) * 4').evaluate({})).toBe(20);
  });

  it('supports variables', () => {
    expect(compile('revenue - cost').evaluate({ revenue: 100, cost: 40 })).toBe(60);
  });

  it('supports exponentiation (right associative)', () => {
    expect(compile('2 ^ 3 ^ 2').evaluate({})).toBe(512);
  });

  it('supports unary minus', () => {
    expect(compile('-x + 5').evaluate({ x: 3 })).toBe(2);
  });

  it('supports functions', () => {
    expect(compile('max(a, b)').evaluate({ a: 2, b: 9 })).toBe(9);
    expect(compile('sqrt(16)').evaluate({})).toBe(4);
    expect(compile('min(3, 1, 2)').evaluate({})).toBe(1);
  });

  it('reports referenced variable names', () => {
    expect(compile('a + b * a').variables.sort()).toEqual(['a', 'b']);
  });

  it('throws ExpressionError on syntax error', () => {
    expect(() => compile('2 +')).toThrow(ExpressionError);
  });

  it('throws ExpressionError on unknown function', () => {
    expect(() => compile('frobnicate(2)')).toThrow(ExpressionError);
  });

  it('throws on wrong arity for fixed-arity functions', () => {
    expect(() => compile('sqrt(1, 2)')).toThrow(ExpressionError);
  });

  it('does not execute arbitrary JS (no eval surface)', () => {
    expect(() => compile('window')).not.toThrow(); // treated as a variable name
    expect(compile('window').variables).toEqual(['window']);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- expression`
Expected: FAIL — cannot find module `./expression`.

- [ ] **Step 3: Implement the expression compiler**

Create `src/core/expression.ts`:
```ts
export class ExpressionError extends Error {}

export interface Compiled {
  evaluate: (scope: Record<string, number>) => number;
  variables: string[];
}

type Token =
  | { kind: 'num'; value: number }
  | { kind: 'ident'; value: string }
  | { kind: 'op'; value: string }
  | { kind: 'paren'; value: '(' | ')' }
  | { kind: 'comma' };

const FUNCTIONS: Record<string, { arity: number | 'variadic'; fn: (a: number[]) => number }> = {
  min: { arity: 'variadic', fn: (a) => Math.min(...a) },
  max: { arity: 'variadic', fn: (a) => Math.max(...a) },
  abs: { arity: 1, fn: (a) => Math.abs(a[0]) },
  log: { arity: 1, fn: (a) => Math.log(a[0]) },
  exp: { arity: 1, fn: (a) => Math.exp(a[0]) },
  sqrt: { arity: 1, fn: (a) => Math.sqrt(a[0]) },
};

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (ch === ' ' || ch === '\t' || ch === '\n') { i++; continue; }
    if (ch >= '0' && ch <= '9') {
      let j = i;
      while (j < input.length && /[0-9.]/.test(input[j])) j++;
      const num = Number(input.slice(i, j));
      if (Number.isNaN(num)) throw new ExpressionError(`Invalid number near "${input.slice(i, j)}"`);
      tokens.push({ kind: 'num', value: num });
      i = j;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i;
      while (j < input.length && /[a-zA-Z0-9_]/.test(input[j])) j++;
      tokens.push({ kind: 'ident', value: input.slice(i, j) });
      i = j;
      continue;
    }
    if ('+-*/^'.includes(ch)) { tokens.push({ kind: 'op', value: ch }); i++; continue; }
    if (ch === '(' || ch === ')') { tokens.push({ kind: 'paren', value: ch }); i++; continue; }
    if (ch === ',') { tokens.push({ kind: 'comma' }); i++; continue; }
    throw new ExpressionError(`Unexpected character "${ch}"`);
  }
  return tokens;
}

type Node = (scope: Record<string, number>) => number;

// Recursive descent parser producing evaluator closures.
function parse(tokens: Token[], vars: Set<string>): Node {
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function parseAddSub(): Node {
    let left = parseTerm();
    while (peek() && peek().kind === 'op' && ['+', '-'].includes((peek() as { value: string }).value)) {
      const op = (next() as { value: string }).value;
      const right = parseTerm();
      const l = left, r = right;
      left = op === '+' ? (s) => l(s) + r(s) : (s) => l(s) - r(s);
    }
    return left;
  }

  function parseTerm(): Node {
    let left = parsePower();
    while (peek() && peek().kind === 'op' && ['*', '/'].includes((peek() as { value: string }).value)) {
      const op = (next() as { value: string }).value;
      const right = parsePower();
      const l = left, r = right;
      left = op === '*' ? (s) => l(s) * r(s) : (s) => l(s) / r(s);
    }
    return left;
  }

  function parsePower(): Node {
    const base = parseUnary();
    if (peek() && peek().kind === 'op' && (peek() as { value: string }).value === '^') {
      next();
      const exp = parsePower(); // right associative
      return (s) => Math.pow(base(s), exp(s));
    }
    return base;
  }

  function parseUnary(): Node {
    if (peek() && peek().kind === 'op' && ['+', '-'].includes((peek() as { value: string }).value)) {
      const op = (next() as { value: string }).value;
      const operand = parseUnary();
      return op === '-' ? (s) => -operand(s) : operand;
    }
    return parsePrimary();
  }

  function parsePrimary(): Node {
    const t = peek();
    if (!t) throw new ExpressionError('Unexpected end of expression');
    if (t.kind === 'num') { next(); const v = t.value; return () => v; }
    if (t.kind === 'paren' && t.value === '(') {
      next();
      const inner = parseAddSub();
      expectParen(')');
      return inner;
    }
    if (t.kind === 'ident') {
      next();
      const name = t.value;
      if (peek() && peek().kind === 'paren' && (peek() as { value: string }).value === '(') {
        next();
        const args: Node[] = [];
        const atClose = () =>
          peek() && peek().kind === 'paren' && (peek() as { value: string }).value === ')';
        if (!atClose()) {
          args.push(parseAddSub());
          while (peek() && peek().kind === 'comma') { next(); args.push(parseAddSub()); }
        }
        expectParen(')');
        const def = FUNCTIONS[name];
        if (!def) throw new ExpressionError(`Unknown function "${name}"`);
        if (def.arity !== 'variadic' && args.length !== def.arity) {
          throw new ExpressionError(`Function "${name}" expects ${def.arity} argument(s)`);
        }
        if (def.arity === 'variadic' && args.length < 2) {
          throw new ExpressionError(`Function "${name}" expects at least 2 arguments`);
        }
        return (s) => def.fn(args.map((a) => a(s)));
      }
      vars.add(name);
      return (s) => {
        const v = s[name];
        if (v === undefined) throw new ExpressionError(`Unknown variable "${name}"`);
        return v;
      };
    }
    throw new ExpressionError('Unexpected token in expression');
  }

  function expectParen(value: ')') {
    const t = next();
    if (!t || t.kind !== 'paren' || t.value !== value) {
      throw new ExpressionError(`Expected "${value}"`);
    }
  }

  const node = parseAddSub();
  if (pos < tokens.length) throw new ExpressionError('Unexpected trailing tokens');
  return node;
}

export function compile(formula: string): Compiled {
  const trimmed = formula.trim();
  if (trimmed === '') throw new ExpressionError('Formula is empty');
  const tokens = tokenize(trimmed);
  const vars = new Set<string>();
  const node = parse(tokens, vars);
  return { evaluate: node, variables: [...vars] };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- expression`
Expected: PASS (all tests).

- [ ] **Step 5: Commit**

```bash
git add src/core/expression.ts src/core/expression.test.ts
git commit -m "feat(core): safe expression compiler (no eval)"
```

---

## Task 6: Simulation engine

**Files:**
- Create: `src/core/engine.ts`, `src/core/engine.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/core/engine.test.ts`:
```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- engine`
Expected: FAIL — cannot find module `./engine`.

- [ ] **Step 3: Implement the engine**

Create `src/core/engine.ts`:
```ts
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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- engine`
Expected: PASS (all tests).

- [ ] **Step 5: Commit**

```bash
git add src/core/engine.ts src/core/engine.test.ts
git commit -m "feat(core): simulation engine over variables + formula"
```

---

## Task 7: Statistics

**Files:**
- Create: `src/core/statistics.ts`, `src/core/statistics.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/core/statistics.test.ts`:
```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- statistics`
Expected: FAIL — cannot find module `./statistics`.

- [ ] **Step 3: Implement statistics**

Create `src/core/statistics.ts`:
```ts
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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- statistics`
Expected: PASS (all tests).

- [ ] **Step 5: Commit**

```bash
git add src/core/statistics.ts src/core/statistics.test.ts
git commit -m "feat(core): summary, histogram, probability, sensitivity, convergence"
```

---

## Task 8: Result assembly helper

**Files:**
- Create: `src/core/runResult.ts`, `src/core/runResult.test.ts`

- [ ] **Step 1: Write failing test**

Create `src/core/runResult.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { computeRunResult } from './runResult';
import type { Model } from './types';

const model: Model = {
  variables: [
    { id: '1', name: 'a', dist: 'normal', params: { mean: 10, sd: 2 } },
    { id: '2', name: 'b', dist: 'uniform', params: { min: 0, max: 4 } },
  ],
  formula: 'a + b',
  trials: 20000,
  seed: 7,
};

describe('computeRunResult', () => {
  it('assembles a full RunResult', () => {
    const res = computeRunResult(model, { bins: 30, convergencePoints: 100 });
    expect(res.outcomes).toHaveLength(20000);
    expect(res.histogram).toHaveLength(30);
    expect(res.summary.mean).toBeCloseTo(12, 0); // 10 + 2
    expect(res.sensitivity).toHaveLength(2);
    expect(res.convergence.length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- runResult`
Expected: FAIL — cannot find module `./runResult`.

- [ ] **Step 3: Implement the assembler**

Create `src/core/runResult.ts`:
```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- runResult`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/runResult.ts src/core/runResult.test.ts
git commit -m "feat(core): assemble full RunResult from a model"
```

---

## Task 9: Web Worker + typed client

**Files:**
- Create: `src/worker/simulation.worker.ts`, `src/worker/workerClient.ts`

- [ ] **Step 1: Implement the worker**

Create `src/worker/simulation.worker.ts`:
```ts
import type { Model, RunResult } from '../core/types';
import { computeRunResult } from '../core/runResult';

export interface WorkerRequest {
  model: Model;
  bins: number;
  convergencePoints: number;
}

export type WorkerResponse =
  | { type: 'result'; result: RunResult }
  | { type: 'error'; message: string };

// Type the handler param as the base MessageEvent and narrow e.data ourselves;
// typing it as MessageEvent<WorkerRequest> trips strictFunctionTypes on the
// contravariant onmessage slot.
self.onmessage = (e: MessageEvent) => {
  const { model, bins, convergencePoints } = e.data as WorkerRequest;
  try {
    const result = computeRunResult(model, { bins, convergencePoints });
    const response: WorkerResponse = { type: 'result', result };
    (self as unknown as Worker).postMessage(response);
  } catch (err) {
    const response: WorkerResponse = {
      type: 'error',
      message: err instanceof Error ? err.message : 'Simulation failed',
    };
    (self as unknown as Worker).postMessage(response);
  }
};
```

- [ ] **Step 2: Implement the typed client**

Create `src/worker/workerClient.ts`:
```ts
import type { Model, RunResult } from '../core/types';
import type { WorkerRequest, WorkerResponse } from './simulation.worker';

export interface RunOptions {
  bins?: number;
  convergencePoints?: number;
}

export function runInWorker(model: Model, opts: RunOptions = {}): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./simulation.worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (e: MessageEvent) => {
      const data = e.data as WorkerResponse;
      if (data.type === 'result') resolve(data.result);
      else reject(new Error(data.message));
      worker.terminate();
    };
    worker.onerror = (e) => {
      reject(new Error(e.message || 'Worker error'));
      worker.terminate();
    };
    const request: WorkerRequest = {
      model,
      bins: opts.bins ?? 40,
      convergencePoints: opts.convergencePoints ?? 150,
    };
    worker.postMessage(request);
  });
}
```

- [ ] **Step 3: Verify type-check passes**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/worker
git commit -m "feat(worker): web worker + typed promise client"
```

---

## Task 10: Scenario state + presets

**Files:**
- Create: `src/state/scenario.ts`, `src/state/presets.ts`

- [ ] **Step 1: Implement scenario helpers**

Create `src/state/scenario.ts`:
```ts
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
```

- [ ] **Step 2: Implement presets**

Create `src/state/presets.ts`:
```ts
import type { Model } from '../core/types';
import { newId } from './scenario';

export interface Preset {
  id: string;
  label: string;
  build: () => Model;
}

export const PRESETS: Preset[] = [
  {
    id: 'startup-profit',
    label: 'Startup profit',
    build: () => ({
      variables: [
        { id: newId(), name: 'revenue', dist: 'normal', params: { mean: 100, sd: 25 } },
        { id: newId(), name: 'cost', dist: 'triangular', params: { min: 40, mode: 55, max: 80 } },
      ],
      formula: 'revenue - cost',
      trials: 10000,
      seed: 42,
    }),
  },
  {
    id: 'project-cost',
    label: 'Project cost estimate',
    build: () => ({
      variables: [
        { id: newId(), name: 'design', dist: 'pert', params: { min: 5, mode: 8, max: 15 } },
        { id: newId(), name: 'build', dist: 'pert', params: { min: 20, mode: 30, max: 55 } },
        { id: newId(), name: 'testing', dist: 'pert', params: { min: 8, mode: 12, max: 25 } },
      ],
      formula: 'design + build + testing',
      trials: 10000,
      seed: 7,
    }),
  },
  {
    id: 'coffee-shop',
    label: 'Coffee-shop break-even',
    build: () => ({
      variables: [
        { id: newId(), name: 'cups', dist: 'normal', params: { mean: 220, sd: 40 } },
        { id: newId(), name: 'price', dist: 'uniform', params: { min: 3.5, max: 5 } },
        { id: newId(), name: 'fixed', dist: 'constant', params: { value: 600 } },
        { id: newId(), name: 'unit_cost', dist: 'triangular', params: { min: 1, mode: 1.4, max: 2 } },
      ],
      formula: 'cups * (price - unit_cost) - fixed',
      trials: 10000,
      seed: 99,
    }),
  },
];
```

- [ ] **Step 3: Verify type-check passes**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/state/scenario.ts src/state/presets.ts
git commit -m "feat(state): scenario helpers and example presets"
```

---

## Task 11: URL state encoding

**Files:**
- Create: `src/state/urlState.ts`, `src/state/urlState.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/state/urlState.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { encodeModel, decodeModel } from './urlState';
import type { Model } from '../core/types';

const model: Model = {
  variables: [
    { id: '1', name: 'a', dist: 'normal', params: { mean: 1, sd: 2 } },
  ],
  formula: 'a * 2',
  trials: 10000,
  seed: 42,
};

describe('url state', () => {
  it('round-trips a model through encode/decode', () => {
    const encoded = encodeModel(model);
    const decoded = decodeModel(encoded);
    expect(decoded).toEqual(model);
  });

  it('returns null for malformed input', () => {
    expect(decodeModel('not-valid-base64-$$$')).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- urlState`
Expected: FAIL — cannot find module `./urlState`.

- [ ] **Step 3: Implement URL state**

Create `src/state/urlState.ts`:
```ts
import type { Model } from '../core/types';

export function encodeModel(model: Model): string {
  const json = JSON.stringify(model);
  // Unicode-safe base64
  return btoa(encodeURIComponent(json));
}

export function decodeModel(encoded: string): Model | null {
  try {
    const json = decodeURIComponent(atob(encoded));
    const parsed = JSON.parse(json);
    if (
      parsed &&
      Array.isArray(parsed.variables) &&
      typeof parsed.formula === 'string' &&
      typeof parsed.trials === 'number' &&
      typeof parsed.seed === 'number'
    ) {
      return parsed as Model;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeModelToUrl(model: Model): void {
  const encoded = encodeModel(model);
  const url = `${window.location.pathname}#m=${encoded}`;
  window.history.replaceState(null, '', url);
}

export function readModelFromUrl(): Model | null {
  const hash = window.location.hash;
  const match = hash.match(/m=([^&]+)/);
  if (!match) return null;
  return decodeModel(match[1]);
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- urlState`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/state/urlState.ts src/state/urlState.test.ts
git commit -m "feat(state): shareable URL encoding of the scenario"
```

---

## Task 12: Formula validation helper (UI-facing)

**Files:**
- Create: `src/state/validation.ts`, `src/state/validation.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/state/validation.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { validateFormula } from './validation';

describe('validateFormula', () => {
  it('accepts a formula whose variables all exist', () => {
    expect(validateFormula('a + b', ['a', 'b']).ok).toBe(true);
  });

  it('rejects a formula referencing an unknown variable', () => {
    const res = validateFormula('a + z', ['a', 'b']);
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/z/);
  });

  it('rejects a syntactically invalid formula', () => {
    expect(validateFormula('a +', ['a']).ok).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- validation`
Expected: FAIL — cannot find module `./validation`.

- [ ] **Step 3: Implement validation**

Create `src/state/validation.ts`:
```ts
import { compile, ExpressionError } from '../core/expression';

export function validateFormula(
  formula: string,
  variableNames: string[],
): { ok: boolean; error?: string } {
  let compiled;
  try {
    compiled = compile(formula);
  } catch (err) {
    return { ok: false, error: err instanceof ExpressionError ? err.message : 'Invalid formula' };
  }
  const known = new Set(variableNames);
  const unknown = compiled.variables.filter((v) => !known.has(v));
  if (unknown.length > 0) {
    return { ok: false, error: `Unknown variable: ${unknown.join(', ')}` };
  }
  return { ok: true };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- validation`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/state/validation.ts src/state/validation.test.ts
git commit -m "feat(state): formula validation against declared variables"
```

---

## Task 13: VariableCard component

**Files:**
- Create: `src/ui/VariableCard.tsx`, `src/ui/VariableCard.test.tsx`

- [ ] **Step 1: Write a failing render/interaction test**

Create `src/ui/VariableCard.test.tsx`:
```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { VariableCard } from './VariableCard';
import type { Variable } from '../core/types';

const variable: Variable = { id: '1', name: 'revenue', dist: 'normal', params: { mean: 100, sd: 20 } };

describe('VariableCard', () => {
  it('renders the variable name and distribution params', () => {
    render(<VariableCard variable={variable} onChange={() => {}} onRemove={() => {}} />);
    expect(screen.getByDisplayValue('revenue')).toBeInTheDocument();
    expect(screen.getByDisplayValue('100')).toBeInTheDocument();
  });

  it('calls onChange when a param is edited', () => {
    const onChange = vi.fn();
    render(<VariableCard variable={variable} onChange={onChange} onRemove={() => {}} />);
    fireEvent.change(screen.getByDisplayValue('100'), { target: { value: '120' } });
    expect(onChange).toHaveBeenCalled();
  });

  it('calls onRemove when the remove button is clicked', () => {
    const onRemove = vi.fn();
    render(<VariableCard variable={variable} onChange={() => {}} onRemove={onRemove} />);
    fireEvent.click(screen.getByLabelText('Remove revenue'));
    expect(onRemove).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- VariableCard`
Expected: FAIL — cannot find module `./VariableCard`.

- [ ] **Step 3: Implement VariableCard**

Create `src/ui/VariableCard.tsx`:
```tsx
import type { Variable, DistributionType } from '../core/types';
import { DISTRIBUTIONS, validateParams } from '../core/distributions';
import { defaultParamsFor } from '../state/scenario';

interface Props {
  variable: Variable;
  onChange: (next: Variable) => void;
  onRemove: () => void;
}

const TYPES = Object.keys(DISTRIBUTIONS) as DistributionType[];

export function VariableCard({ variable, onChange, onRemove }: Props) {
  const def = DISTRIBUTIONS[variable.dist];
  const validity = validateParams(variable.dist, variable.params);

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="mb-2 flex items-center gap-2">
        <input
          className="min-w-0 flex-1 rounded border border-slate-200 px-2 py-1 text-sm font-medium text-slate-900 focus:border-indigo-400 focus:outline-none"
          value={variable.name}
          onChange={(e) => onChange({ ...variable, name: e.target.value })}
        />
        <select
          className="rounded bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-600"
          value={variable.dist}
          onChange={(e) => {
            const dist = e.target.value as DistributionType;
            onChange({ ...variable, dist, params: defaultParamsFor(dist) });
          }}
        >
          {TYPES.map((t) => (
            <option key={t} value={t}>{DISTRIBUTIONS[t].label}</option>
          ))}
        </select>
        <button
          aria-label={`Remove ${variable.name}`}
          className="rounded px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          onClick={onRemove}
        >
          ✕
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {def.params.map((spec) => (
          <label key={spec.key} className="flex-1 text-[11px] text-slate-500">
            {spec.label}
            <input
              type="number"
              step="any"
              className="mt-0.5 w-full rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 focus:border-indigo-400 focus:outline-none"
              value={variable.params[spec.key]}
              onChange={(e) =>
                onChange({
                  ...variable,
                  params: { ...variable.params, [spec.key]: Number(e.target.value) },
                })
              }
            />
          </label>
        ))}
      </div>
      {!validity.ok && (
        <p className="mt-1 text-[11px] text-red-500">{validity.error}</p>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- VariableCard`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/VariableCard.tsx src/ui/VariableCard.test.tsx
git commit -m "feat(ui): variable editor card"
```

---

## Task 14: FormulaInput component

**Files:**
- Create: `src/ui/FormulaInput.tsx`, `src/ui/FormulaInput.test.tsx`

- [ ] **Step 1: Write a failing test**

Create `src/ui/FormulaInput.test.tsx`:
```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FormulaInput } from './FormulaInput';

describe('FormulaInput', () => {
  it('shows valid state for a good formula', () => {
    render(<FormulaInput formula="a + b" variableNames={['a', 'b']} onChange={() => {}} />);
    expect(screen.getByText(/valid/i)).toBeInTheDocument();
  });

  it('shows an error for an unknown variable', () => {
    render(<FormulaInput formula="a + z" variableNames={['a']} onChange={() => {}} />);
    expect(screen.getByText(/unknown variable/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- FormulaInput`
Expected: FAIL — cannot find module `./FormulaInput`.

- [ ] **Step 3: Implement FormulaInput**

Create `src/ui/FormulaInput.tsx`:
```tsx
import { validateFormula } from '../state/validation';

interface Props {
  formula: string;
  variableNames: string[];
  onChange: (formula: string) => void;
}

export function FormulaInput({ formula, variableNames, onChange }: Props) {
  const validity = validateFormula(formula, variableNames);
  return (
    <div>
      <div className="flex items-center justify-between rounded-lg bg-slate-900 px-3 py-2">
        <input
          className="flex-1 bg-transparent font-mono text-sm text-indigo-200 placeholder-slate-500 focus:outline-none"
          value={formula}
          spellCheck={false}
          placeholder="e.g. revenue - cost"
          onChange={(e) => onChange(e.target.value)}
        />
        <span className={`ml-2 text-xs ${validity.ok ? 'text-emerald-400' : 'text-red-400'}`}>
          {validity.ok ? '✓ valid' : '✕'}
        </span>
      </div>
      {!validity.ok && validity.error && (
        <p className="mt-1 text-xs text-red-500">{validity.error}</p>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- FormulaInput`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/FormulaInput.tsx src/ui/FormulaInput.test.tsx
git commit -m "feat(ui): formula input with live validation"
```

---

## Task 15: ModelPanel component

**Files:**
- Create: `src/ui/ModelPanel.tsx`

- [ ] **Step 1: Implement ModelPanel**

Create `src/ui/ModelPanel.tsx`:
```tsx
import type { Model, Variable } from '../core/types';
import { VariableCard } from './VariableCard';
import { FormulaInput } from './FormulaInput';
import { newVariable } from '../state/scenario';

interface Props {
  model: Model;
  onChange: (next: Model) => void;
}

export function ModelPanel({ model, onChange }: Props) {
  const updateVariable = (id: string, next: Variable) =>
    onChange({ ...model, variables: model.variables.map((v) => (v.id === id ? next : v)) });

  const removeVariable = (id: string) =>
    onChange({ ...model, variables: model.variables.filter((v) => v.id !== id) });

  const addVariable = () => {
    const name = `x${model.variables.length + 1}`;
    onChange({ ...model, variables: [...model.variables, newVariable(name)] });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
        Input Variables
      </div>
      {model.variables.map((v) => (
        <VariableCard
          key={v.id}
          variable={v}
          onChange={(next) => updateVariable(v.id, next)}
          onRemove={() => removeVariable(v.id)}
        />
      ))}
      <button
        className="rounded-lg border border-dashed border-slate-300 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
        onClick={addVariable}
      >
        + Add variable
      </button>
      <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
        Output Formula
      </div>
      <FormulaInput
        formula={model.formula}
        variableNames={model.variables.map((v) => v.name)}
        onChange={(formula) => onChange({ ...model, formula })}
      />
    </div>
  );
}
```

- [ ] **Step 2: Verify type-check passes**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/ui/ModelPanel.tsx
git commit -m "feat(ui): model panel composing variables + formula"
```

---

## Task 16: StatCards component

**Files:**
- Create: `src/ui/StatCards.tsx`

- [ ] **Step 1: Implement StatCards**

Create `src/ui/StatCards.tsx`:
```tsx
import type { SummaryStats } from '../core/types';

interface Props {
  summary: SummaryStats;
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (abs >= 1000 || (abs < 0.01 && abs > 0)) return n.toExponential(2);
  return n.toFixed(2);
}

export function StatCards({ summary }: Props) {
  const cards: { label: string; value: number; title?: string }[] = [
    { label: 'MEAN', value: summary.mean },
    { label: 'MEDIAN', value: summary.median },
    { label: 'STD', value: summary.std },
    { label: 'P5', value: summary.p5 },
    { label: 'P95', value: summary.p95 },
  ];
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {cards.map((c) => (
        <div
          key={c.label}
          className="rounded-lg border border-slate-200 bg-white p-2"
          title={`min ${fmt(summary.min)} · max ${fmt(summary.max)}`}
        >
          <div className="text-[9px] font-semibold tracking-wide text-slate-400">{c.label}</div>
          <div className="text-lg font-bold text-slate-900">{fmt(c.value)}</div>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Verify type-check passes**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/ui/StatCards.tsx
git commit -m "feat(ui): summary stat cards"
```

---

## Task 17: HistogramChart with draggable threshold

**Files:**
- Create: `src/ui/HistogramChart.tsx`

- [ ] **Step 1: Implement HistogramChart**

Create `src/ui/HistogramChart.tsx`:
```tsx
import { useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, ReferenceLine, ResponsiveContainer, Tooltip,
} from 'recharts';
import type { HistogramBin } from '../core/types';
import { probabilityAbove } from '../core/statistics';

interface Props {
  histogram: HistogramBin[];
  outcomes: number[];
}

export function HistogramChart({ histogram, outcomes }: Props) {
  const domain = useMemo(() => {
    if (histogram.length === 0) return { min: 0, max: 1 };
    return { min: histogram[0].x0, max: histogram[histogram.length - 1].x1 };
  }, [histogram]);

  const [threshold, setThreshold] = useState<number>(
    () => (domain.min + domain.max) / 2,
  );

  const data = histogram.map((b) => ({ mid: (b.x0 + b.x1) / 2, count: b.count }));
  const prob = probabilityAbove(outcomes, threshold);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs text-slate-500">Distribution of outcomes</span>
        <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
          P(outcome &gt; {threshold.toFixed(1)}) = {(prob * 100).toFixed(1)}%
        </span>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data}>
          <XAxis
            dataKey="mid"
            type="number"
            domain={[domain.min, domain.max]}
            tickFormatter={(v) => Number(v).toFixed(0)}
            tick={{ fontSize: 10, fill: '#94a3b8' }}
          />
          <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
          <Tooltip
            formatter={(value) => [value, 'count']}
            labelFormatter={(label) => `~${Number(label).toFixed(1)}`}
          />
          <Bar dataKey="count" fill="#6366f1" radius={[2, 2, 0, 0]} />
          <ReferenceLine x={threshold} stroke="#ef4444" strokeDasharray="4 4" />
        </BarChart>
      </ResponsiveContainer>
      <input
        type="range"
        min={domain.min}
        max={domain.max}
        step={(domain.max - domain.min) / 200 || 1}
        value={threshold}
        onChange={(e) => setThreshold(Number(e.target.value))}
        className="mt-2 w-full accent-red-500"
      />
      <div className="flex justify-between text-[10px] text-slate-400">
        <span>{domain.min.toFixed(1)}</span>
        <span>drag to set threshold</span>
        <span>{domain.max.toFixed(1)}</span>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify type-check passes**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/ui/HistogramChart.tsx
git commit -m "feat(ui): histogram with draggable probability threshold"
```

---

## Task 18: SensitivityChart (tornado)

**Files:**
- Create: `src/ui/SensitivityChart.tsx`, `src/ui/SensitivityChart.test.tsx`

> Built with divs rather than raw SVG: SVG attributes don't support CSS `calc()`,
> which makes centered diverging bars fiddly. CSS positioning is reliable and
> responsive.

- [ ] **Step 1: Write a failing test**

Create `src/ui/SensitivityChart.test.tsx`:
```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SensitivityChart } from './SensitivityChart';

describe('SensitivityChart', () => {
  it('renders a row per variable with its correlation', () => {
    render(
      <SensitivityChart
        items={[
          { variable: 'revenue', correlation: 0.82 },
          { variable: 'cost', correlation: -0.41 },
        ]}
      />,
    );
    expect(screen.getByText('revenue')).toBeInTheDocument();
    expect(screen.getByText('cost')).toBeInTheDocument();
    expect(screen.getByText('0.82')).toBeInTheDocument();
    expect(screen.getByText('-0.41')).toBeInTheDocument();
  });

  it('renders an empty-state message when there is no data', () => {
    render(<SensitivityChart items={[]} />);
    expect(screen.getByText(/no data/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- SensitivityChart`
Expected: FAIL — cannot find module `./SensitivityChart`.

- [ ] **Step 3: Implement SensitivityChart**

Create `src/ui/SensitivityChart.tsx`:
```tsx
import type { SensitivityItem } from '../core/types';

interface Props {
  items: SensitivityItem[];
}

export function SensitivityChart({ items }: Props) {
  if (items.length === 0) return <p className="text-sm text-slate-400">No data.</p>;
  const maxAbs = Math.max(...items.map((i) => Math.abs(i.correlation)), 0.0001);

  return (
    <div>
      <p className="mb-3 text-xs text-slate-500">
        Which input drives the most uncertainty in the output (correlation with result)
      </p>
      <div className="flex flex-col gap-2">
        {items.map((item) => {
          const frac = Math.abs(item.correlation) / maxAbs;
          const positive = item.correlation >= 0;
          return (
            <div key={item.variable} className="flex items-center gap-2 text-xs">
              <span className="w-24 shrink-0 truncate text-right text-slate-600">
                {item.variable}
              </span>
              <div className="relative h-5 flex-1">
                <div className="absolute left-1/2 top-0 h-full border-l border-slate-200" />
                <div
                  className={`absolute top-0 h-full ${positive ? 'rounded-r' : 'rounded-l'}`}
                  style={{
                    width: `${frac * 50}%`,
                    left: positive ? '50%' : undefined,
                    right: positive ? undefined : '50%',
                    backgroundColor: positive ? '#6366f1' : '#f97316',
                  }}
                />
              </div>
              <span className="w-12 shrink-0 tabular-nums text-slate-500">
                {item.correlation.toFixed(2)}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-slate-400">
        <span>← negative</span><span>positive →</span>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- SensitivityChart`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/SensitivityChart.tsx src/ui/SensitivityChart.test.tsx
git commit -m "feat(ui): sensitivity tornado chart"
```

---

## Task 19: ConvergenceChart

**Files:**
- Create: `src/ui/ConvergenceChart.tsx`

- [ ] **Step 1: Implement ConvergenceChart**

Create `src/ui/ConvergenceChart.tsx`:
```tsx
import {
  LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip,
} from 'recharts';
import type { ConvergencePoint } from '../core/types';

interface Props {
  points: ConvergencePoint[];
}

export function ConvergenceChart({ points }: Props) {
  return (
    <div>
      <p className="mb-2 text-xs text-slate-500">
        Running mean stabilizing as the number of trials grows
      </p>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={points}>
          <XAxis
            dataKey="trials"
            type="number"
            domain={['dataMin', 'dataMax']}
            tick={{ fontSize: 10, fill: '#94a3b8' }}
          />
          <YAxis
            domain={['auto', 'auto']}
            tick={{ fontSize: 10, fill: '#94a3b8' }}
            tickFormatter={(v) => Number(v).toFixed(1)}
          />
          <Tooltip
            formatter={(value) => [Number(value).toFixed(3), 'running mean']}
            labelFormatter={(label) => `${label} trials`}
          />
          <Line type="monotone" dataKey="mean" stroke="#6366f1" dot={false} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **Step 2: Verify type-check passes**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/ui/ConvergenceChart.tsx
git commit -m "feat(ui): convergence line chart"
```

---

## Task 20: ResultsPanel (tabbed)

**Files:**
- Create: `src/ui/ResultsPanel.tsx`

- [ ] **Step 1: Implement ResultsPanel**

Create `src/ui/ResultsPanel.tsx`:
```tsx
import { useState } from 'react';
import type { RunResult } from '../core/types';
import { StatCards } from './StatCards';
import { HistogramChart } from './HistogramChart';
import { SensitivityChart } from './SensitivityChart';
import { ConvergenceChart } from './ConvergenceChart';

type Tab = 'histogram' | 'sensitivity' | 'convergence';

interface Props {
  result: RunResult | null;
  running: boolean;
  error: string | null;
}

const TABS: { id: Tab; label: string }[] = [
  { id: 'histogram', label: 'Histogram' },
  { id: 'sensitivity', label: 'Sensitivity' },
  { id: 'convergence', label: 'Convergence' },
];

export function ResultsPanel({ result, running, error }: Props) {
  const [tab, setTab] = useState<Tab>('histogram');

  if (error) {
    return <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">{error}</div>;
  }
  if (running) {
    return <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">Running simulation…</div>;
  }
  if (!result) {
    return <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">Press Run to simulate.</div>;
  }

  return (
    <div className="flex flex-col gap-3">
      <StatCards summary={result.summary} />
      <div className="flex gap-1 text-xs">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-t-md px-3 py-1.5 font-medium ${
              tab === t.id ? 'bg-indigo-500 text-white' : 'border border-b-0 border-slate-200 bg-white text-slate-500'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="rounded-lg rounded-tl-none border border-slate-200 bg-white p-3">
        {tab === 'histogram' && <HistogramChart histogram={result.histogram} outcomes={result.outcomes} />}
        {tab === 'sensitivity' && <SensitivityChart items={result.sensitivity} />}
        {tab === 'convergence' && <ConvergenceChart points={result.convergence} />}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify type-check passes**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/ui/ResultsPanel.tsx
git commit -m "feat(ui): tabbed results panel"
```

---

## Task 21: TopBar component

**Files:**
- Create: `src/ui/TopBar.tsx`

- [ ] **Step 1: Implement TopBar**

Create `src/ui/TopBar.tsx`:
```tsx
import { PRESETS } from '../state/presets';
import { TRIAL_OPTIONS } from '../state/scenario';
import type { Model } from '../core/types';

interface Props {
  trials: number;
  running: boolean;
  canRun: boolean;
  onTrialsChange: (n: number) => void;
  onLoadPreset: (model: Model) => void;
  onRun: () => void;
  onShare: () => void;
}

export function TopBar({ trials, running, canRun, onTrialsChange, onLoadPreset, onRun, onShare }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
      <span className="text-sm font-bold text-slate-900">🎲 MonteCarlo Studio</span>
      <div className="flex flex-wrap items-center gap-2">
        <select
          className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600"
          defaultValue=""
          onChange={(e) => {
            const preset = PRESETS.find((p) => p.id === e.target.value);
            if (preset) onLoadPreset(preset.build());
            e.target.value = '';
          }}
        >
          <option value="" disabled>Examples ▾</option>
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
        </select>
        <select
          className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600"
          value={trials}
          onChange={(e) => onTrialsChange(Number(e.target.value))}
        >
          {TRIAL_OPTIONS.map((n) => (
            <option key={n} value={n}>{n.toLocaleString()} trials</option>
          ))}
        </select>
        <button
          onClick={onShare}
          className="rounded-md border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:bg-slate-50"
        >
          Share
        </button>
        <button
          onClick={onRun}
          disabled={running || !canRun}
          className="rounded-md bg-indigo-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {running ? 'Running…' : '▶ Run'}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify type-check passes**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/ui/TopBar.tsx
git commit -m "feat(ui): top bar with presets, trials, run, share"
```

---

## Task 22: App wiring

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/main.tsx` (ensure it imports `./index.css`)

- [ ] **Step 1: Implement App**

Replace `src/App.tsx`:
```tsx
import { useEffect, useMemo, useState } from 'react';
import type { Model, RunResult } from './core/types';
import { defaultModel } from './state/scenario';
import { validateFormula } from './state/validation';
import { validateParams } from './core/distributions';
import { readModelFromUrl, writeModelToUrl } from './state/urlState';
import { runInWorker } from './worker/workerClient';
import { TopBar } from './ui/TopBar';
import { ModelPanel } from './ui/ModelPanel';
import { ResultsPanel } from './ui/ResultsPanel';

export default function App() {
  const [model, setModel] = useState<Model>(() => readModelFromUrl() ?? defaultModel());
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canRun = useMemo(() => {
    const names = model.variables.map((v) => v.name);
    if (new Set(names).size !== names.length) return false;
    if (!validateFormula(model.formula, names).ok) return false;
    return model.variables.every((v) => validateParams(v.dist, v.params).ok);
  }, [model]);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const res = await runInWorker(model);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Simulation failed');
    } finally {
      setRunning(false);
    }
  };

  // Keep the URL in sync so the scenario is always shareable.
  useEffect(() => {
    writeModelToUrl(model);
  }, [model]);

  const share = async () => {
    writeModelToUrl(model);
    try {
      await navigator.clipboard.writeText(window.location.href);
      alert('Shareable link copied to clipboard.');
    } catch {
      // Clipboard may be unavailable; URL is already updated.
    }
  };

  return (
    <div className="flex h-full flex-col">
      <TopBar
        trials={model.trials}
        running={running}
        canRun={canRun}
        onTrialsChange={(n) => setModel({ ...model, trials: n })}
        onLoadPreset={(m) => { setModel(m); setResult(null); }}
        onRun={run}
        onShare={share}
      />
      <div className="flex flex-1 flex-col gap-3 overflow-auto p-3 lg:flex-row">
        <div className="lg:w-[38%] lg:min-w-[320px]">
          <ModelPanel model={model} onChange={setModel} />
        </div>
        <div className="flex-1">
          <ResultsPanel result={result} running={running} error={error} />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Ensure `main.tsx` imports the stylesheet**

Confirm `src/main.tsx` contains `import './index.css';`. If missing, add it.

- [ ] **Step 3: Verify build + full test suite**

Run:
```bash
npx tsc --noEmit
npm test
npm run build
```
Expected: type-check clean, all tests PASS, build succeeds.

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx src/main.tsx
git commit -m "feat(app): wire model panel, worker, and results together"
```

---

## Task 23: Manual verification + README

**Files:**
- Create: `README.md`

- [ ] **Step 1: Run the dev server and verify the core loop by hand**

Run: `npm run dev`
Then in the browser at the shown localhost URL, confirm:
- Default model (revenue − cost) is present.
- Pressing **Run** populates stat cards and the histogram within ~1s.
- Dragging the threshold updates the `P(outcome > x)` readout.
- The **Sensitivity** and **Convergence** tabs render.
- Selecting an **Example** preset replaces the model; Run works.
- Changing **trials** to 100,000 still runs without freezing the UI.
- **Share** copies a URL; opening it in a new tab restores the scenario.

- [ ] **Step 2: Write the README**

Create `README.md`:
```markdown
# MonteCarlo Studio

A browser-only, general-purpose Monte Carlo simulator. Define uncertain input
variables, write an output formula, and run up to 100,000 trials entirely in your
browser — results include a distribution histogram, an interactive probability
query, a sensitivity (tornado) chart, and a convergence view.

## Tech

React + TypeScript + Vite, Tailwind CSS v4, Recharts. The computation core is a
pure, fully-tested module (`src/core`) run inside a Web Worker so the UI never
blocks. No backend; deploys as static files.

## Develop

```bash
npm install
npm run dev      # start dev server
npm test         # run the test suite
npm run build    # production build to dist/
```

## How it works

Each input variable has a probability distribution (Uniform, Normal, Lognormal,
Triangular, PERT, Bernoulli, Constant). On each of N trials the app samples every
variable and evaluates the output formula; the resulting outcomes are summarized
and visualized. Scenarios are encoded in the URL for sharing.
```

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: add project README"
```

---

## Task 24: Production polish pass

**Files:**
- Modify: `index.html`

- [ ] **Step 1: Set the page title and meta**

In `index.html`, set `<title>MonteCarlo Studio</title>` and add inside `<head>`:
```html
<meta name="description" content="Browser-based general-purpose Monte Carlo simulator." />
```

- [ ] **Step 2: Final full verification**

Run:
```bash
npm test
npm run build
```
Expected: all tests PASS; build succeeds with no errors.

- [ ] **Step 3: Commit**

```bash
git add index.html
git commit -m "chore: page title and meta"
```

---

## Self-Review Notes (for the executor)

- **Spec coverage:** stack (Task 1), distributions incl. PERT (Task 4), safe formula engine (Task 5), seedable engine (Task 6), summary/histogram/probability/sensitivity/convergence (Task 7), worker (Task 9), presets (Task 10), URL sharing (Task 11), Clean Light two-column responsive UI (Tasks 13–22). All spec sections map to a task.
- **Determinism:** verified in Task 6 (same seed → identical outcomes) and guaranteed by threading one `mulberry32(seed)` instance through the whole run.
- **No `eval`:** formula handled entirely by the custom compiler (Task 5).
- **Type consistency:** `Model`, `Variable`, `RunResult`, `SummaryStats`, `HistogramBin`, `SensitivityItem`, `ConvergencePoint` defined once in `types.ts` and imported everywhere; `runInWorker` returns `RunResult`; `computeRunResult` is the single assembly point used by the worker.
```
