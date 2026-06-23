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
