import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { VariableCard } from './VariableCard';
import type { Variable } from '../core/types';

const variable: Variable = { id: '1', name: 'revenue', dist: 'normal', params: { mean: 100, sd: 20 } };

describe('VariableCard', () => {
  it('renders the variable name and distribution params', () => {
    render(<VariableCard variable={variable} onChange={() => {}} onRemove={() => {}} />);
    expect(screen.getByDisplayValue('revenue')).toBeInTheDocument();
    expect(screen.getByDisplayValue('100')).toBeInTheDocument();
  });

  it('calls onChange when a param is edited', () => {
    const onChange = vi.fn();
    render(<VariableCard variable={variable} onChange={onChange} onRemove={() => {}} />);
    fireEvent.change(screen.getByDisplayValue('100'), { target: { value: '120' } });
    expect(onChange).toHaveBeenCalled();
  });

  it('calls onRemove when the remove button is clicked', () => {
    const onRemove = vi.fn();
    render(<VariableCard variable={variable} onChange={() => {}} onRemove={onRemove} />);
    fireEvent.click(screen.getByLabelText('Remove revenue'));
    expect(onRemove).toHaveBeenCalled();
  });
});
