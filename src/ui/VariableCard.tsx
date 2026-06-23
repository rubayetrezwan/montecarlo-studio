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
