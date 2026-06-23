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
