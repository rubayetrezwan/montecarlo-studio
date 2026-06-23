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
