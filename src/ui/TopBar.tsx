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
