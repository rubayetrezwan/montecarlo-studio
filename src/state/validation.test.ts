import { describe, it, expect } from 'vitest';
import { validateFormula } from './validation';

describe('validateFormula', () => {
  it('accepts a formula whose variables all exist', () => {
    expect(validateFormula('a + b', ['a', 'b']).ok).toBe(true);
  });

  it('rejects a formula referencing an unknown variable', () => {
    const res = validateFormula('a + z', ['a', 'b']);
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/z/);
  });

  it('rejects a syntactically invalid formula', () => {
    expect(validateFormula('a +', ['a']).ok).toBe(false);
  });
});
