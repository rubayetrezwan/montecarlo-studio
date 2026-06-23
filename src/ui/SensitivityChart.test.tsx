import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SensitivityChart } from './SensitivityChart';

describe('SensitivityChart', () => {
  it('renders a row per variable with its correlation', () => {
    render(
      <SensitivityChart
        items={[
          { variable: 'revenue', correlation: 0.82 },
          { variable: 'cost', correlation: -0.41 },
        ]}
      />,
    );
    expect(screen.getByText('revenue')).toBeInTheDocument();
    expect(screen.getByText('cost')).toBeInTheDocument();
    expect(screen.getByText('0.82')).toBeInTheDocument();
    expect(screen.getByText('-0.41')).toBeInTheDocument();
  });

  it('renders an empty-state message when there is no data', () => {
    render(<SensitivityChart items={[]} />);
    expect(screen.getByText(/no data/i)).toBeInTheDocument();
  });
});
