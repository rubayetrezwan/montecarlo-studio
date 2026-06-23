import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FormulaInput } from './FormulaInput';

describe('FormulaInput', () => {
  it('shows valid state for a good formula', () => {
    render(<FormulaInput formula="a + b" variableNames={['a', 'b']} onChange={() => {}} />);
    expect(screen.getByText(/valid/i)).toBeInTheDocument();
  });

  it('shows an error for an unknown variable', () => {
    render(<FormulaInput formula="a + z" variableNames={['a']} onChange={() => {}} />);
    expect(screen.getByText(/unknown variable/i)).toBeInTheDocument();
  });
});
