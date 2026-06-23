# MonteCarlo Studio — Design Spec

**Date:** 2026-06-24
**Status:** Approved (design phase)
**Type:** Portfolio / showcase web app

## Summary

A browser-only, general-purpose Monte Carlo simulator. A user defines uncertain
input variables (each with a probability distribution), writes an output formula
that combines them, runs tens of thousands of random trials, and explores the
resulting distribution of outcomes through interactive charts.

The piece is a portfolio showcase: priorities are a polished UI, a demo that lands
in one click, and code that signals competence (clean architecture, work moved off
the main thread, no flaky backend to keep alive).

## Goals

- Let anyone model an uncertain quantity without installing anything.
- Run 100k+ trials with no perceptible UI lag.
- Produce analyst-grade results: distribution, probabilities, sensitivity, convergence.
- Be instantly demoable and shareable via a single URL.

## Non-Goals (v1 — YAGNI)

- User accounts, login, or server-side persistence.
- Database-backed scenario storage.
- Correlated input variables.
- Multiple simultaneous output formulas.
- CSV/Excel import or export.

These are deliberately deferred; the architecture should not preclude them, but none
ship in v1.

## Architecture

Browser-only single-page app. No backend.

- **Framework:** React + TypeScript, bundled with Vite.
- **Styling:** Tailwind CSS. "Clean Light" theme — white surfaces, slate text,
  a single indigo accent (`#6366f1`), charts carrying the color.
- **Compute:** the simulation runs in a **Web Worker** so the main thread stays
  responsive during large runs. The worker receives the model, returns the raw
  outcome array plus derived summaries.
- **Hosting:** static deploy (Vercel / Netlify / GitHub Pages), free, always-on.

### Module boundaries

The app is split into small units with clear responsibilities:

| Unit | Responsibility | Depends on |
|------|----------------|------------|
| `distributions` | Sample each supported distribution given its params; validate params. | seedable RNG |
| `rng` | Seedable pseudo-random generator (reproducible runs). | — |
| `expression` | Parse + safely evaluate the output formula against a row of variable values. No `eval`. | — |
| `engine` | Orchestrate a run: sample N trials, evaluate formula per trial, return outcomes. | distributions, expression |
| `statistics` | Histogram binning, percentiles, mean/median/std, P(x>threshold), sensitivity, convergence series. | — |
| `worker` | Web Worker wrapper around `engine` + `statistics`; message protocol with the UI. | engine, statistics |
| `state` | Scenario model (variables, formula, trial count, seed); URL encode/decode. | — |
| `ui/*` | React components: model panel, result panel, charts. | state, worker |

Each unit is pure/testable in isolation. The UI depends on the worker through a
typed message interface, not on the engine internals.

## Model Definition (left panel)

### Input variables

Each variable is a card with:
- a **name** (used as an identifier in the formula),
- a **distribution type**, and
- the **parameters** for that distribution.

Starter distributions (v1):

| Distribution | Parameters | Notes |
|--------------|-----------|-------|
| Constant | value | A fixed number. |
| Uniform | min, max | Flat between bounds. |
| Normal | mean, sd | Gaussian. |
| Lognormal | mean, sd (of log) | Positive, right-skewed. |
| Triangular | min, mode, max | Estimation favorite. |
| PERT | min, mode, max | Smooth estimation curve. |
| Bernoulli | p | 0/1 outcome. |

Adding more later is a matter of one entry in the distribution registry plus a
sampler function.

### Output formula

A single text input referencing variable names, e.g. `revenue - cost`.

- Supported operators: `+ - * / ^`, parentheses.
- Supported functions: `min, max, abs, log, exp, sqrt` (extendable).
- Evaluated by a small custom parser/evaluator — **never** JavaScript `eval`.
- Live validation: a ✓/✗ indicator and a human-readable error (unknown variable,
  syntax error, etc.).

## Simulation Engine

- Pure function: `run(model, trials, seed) -> number[]` (outcomes).
- For each trial: draw one sample from every variable, bind names to values,
  evaluate the formula.
- **Trial count** selectable: 1k / 10k / 100k. Default 10k.
- **Seedable RNG** so a given scenario reproduces exactly (and so the URL fully
  captures a run).
- Runs inside the Web Worker; progress can be reported for the 100k case.

## Results (right panel, tabbed)

A row of **stat cards** sits above the tabs: mean, median, std dev, P5, P95
(min/max available on hover).

Three tabs share the outcome data:

1. **Histogram** — binned outcomes as bars, with percentile markers. A
   **draggable vertical threshold** reports `P(outcome > x)` (and the complement)
   live as it moves. This is the centerpiece interaction.
2. **Sensitivity (tornado)** — ranks input variables by how much each contributes
   to output variance/spread. Horizontal bars, largest driver on top.
3. **Convergence** — running mean (and/or a percentile) plotted against trial
   count, showing the estimate stabilize as samples accumulate.

Charting: Recharts for histogram and convergence; a hand-rolled SVG tornado chart
for sensitivity (full control over the diverging-bar layout).

## Layout & UX

- **Two-column** desktop layout: model on the left (~38%), results on the right.
  Top bar holds the app name, an **Examples** menu, a **trials** selector, and the
  **Run** button.
- **Responsive:** columns stack vertically on narrow screens; model collapses
  above results.
- Validation errors surface inline; Run is disabled while the formula is invalid.

## Niceties

- **Preset example scenarios** (2–3) loadable from the Examples menu — e.g.
  "Project cost estimate", "Startup profit", "Coffee-shop break-even". Each loads a
  complete, runnable model so the value is obvious in one click.
- **Shareable URL:** the full scenario (variables, formula, trials, seed) is encoded
  into the URL. Copying the link reproduces the exact configuration — no backend,
  no accounts.

## Testing Strategy

- **Unit tests** for the pure cores: `distributions` (sampled mean/variance within
  tolerance for a known seed), `expression` (parsing + evaluation, error cases),
  `statistics` (percentiles, histogram bins, P(x>t), known-input convergence).
- **Determinism test:** same model + seed → identical outcomes.
- **Engine integration test:** a small analytic model (e.g. sum of two uniforms)
  whose distribution is known, checked against expected mean/percentiles within
  tolerance.
- **Component tests** for formula validation feedback and threshold interaction.

## Build Phases (suggested)

1. **Engine core** — rng, distributions, expression parser, engine, statistics
   (all pure, fully unit-tested) — no UI.
2. **Worker + minimal UI** — wire the engine into a Web Worker; bare model panel +
   Run + histogram. Prove the loop end-to-end.
3. **Full results** — stat cards, probability threshold, sensitivity, convergence.
4. **Polish** — Clean Light styling, responsive layout, example presets, URL sharing.

## Open Questions

None blocking. Distribution set, charting library, and preset choices are decided
above and revisitable during build.
