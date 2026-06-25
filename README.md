# MonteCarlo Studio

**Live demo: https://rubayetrezwan.github.io/montecarlo-studio/**

A browser-only, general-purpose Monte Carlo simulator. Define uncertain input
variables, write an output formula, and run up to 100,000 trials entirely in your
browser — results include a distribution histogram, an interactive probability
query, a sensitivity (tornado) chart, and a convergence view.

No backend, no accounts, no data leaves your machine. The whole simulation runs
client-side in a Web Worker, and scenarios are encoded in the URL so you can share
a configured run with a link.

## Prerequisites

- **Node.js 18 or newer** (the repo pins **20** in `.nvmrc`; if you use `nvm`, run `nvm use`).
- npm (ships with Node).

Check your version:

```bash
node --version   # should print v18.x or newer
```

## Run it locally

```bash
git clone <this-repo-url>
cd monte-carlo
npm install      # install dependencies (uses the committed package-lock.json)
npm run dev      # start the dev server, then open the printed http://localhost URL
```

That's the whole setup — there is nothing else to configure.

## Other commands

```bash
npm test         # run the test suite (Vitest)
npm run build    # type-check and produce a production build in dist/
npm run preview  # serve the production build locally
```

## Deploying

The production build is plain static files (`dist/`), so it runs on any static
host. The repo uses relative asset paths, so it works at any URL depth with no
per-host tweaks.

**Render (configured):** a [`render.yaml`](render.yaml) blueprint is included.
In the Render dashboard choose **New → Blueprint** and select this repo, or
create a **Static Site** manually with:

- **Build command:** `npm ci --include=dev && npm run build`
- **Publish directory:** `dist`

Render auto-detects the Node version from `.nvmrc` and redeploys on every push.

**Other hosts:** Vercel / Netlify work with the same build command and `dist`
output; GitHub Pages works by publishing `dist/` to a `gh-pages` branch.

## How it works

Each input variable has a probability distribution (Uniform, Normal, Lognormal,
Triangular, PERT, Bernoulli, or Constant). On each of N trials the app samples
every variable and evaluates the output formula; the resulting outcomes are
summarized and visualized.

The code is organized as a pure, fully-tested computation core (`src/core`) — a
seedable RNG, the distribution samplers, a safe formula compiler (no `eval`), the
trial engine, and the statistics — wrapped by a Web Worker (`src/worker`) so heavy
runs never block the UI. The React UI (`src/ui`) talks to the worker through a
typed client and renders results with Recharts.

## Tech

React + TypeScript + Vite, Tailwind CSS v4, Recharts, Vitest.
