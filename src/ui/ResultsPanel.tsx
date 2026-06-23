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
