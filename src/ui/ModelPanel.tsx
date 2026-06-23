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
