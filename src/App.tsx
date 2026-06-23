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
