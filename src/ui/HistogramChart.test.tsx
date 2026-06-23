import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HistogramChart } from './HistogramChart';
import type { HistogramBin } from '../core/types';

function bins(min: number, max: number, count: number): HistogramBin[] {
  const width = (max - min) / count;
  return Array.from({ length: count }, (_, i) => ({
    x0: min + i * width,
    x1: min + (i + 1) * width,
    count: 1,
  }));
}

describe('HistogramChart', () => {
  it('centers the probability threshold on the outcome domain', () => {
    render(<HistogramChart histogram={bins(0, 100, 10)} outcomes={[0, 25, 50, 75, 100]} />);
    // Center of [0, 100] is 50.
    expect(screen.getByText(/P\(outcome > 50\.0\)/)).toBeInTheDocument();
  });

  it('recenters the threshold when a new run changes the domain', () => {
    const { rerender } = render(
      <HistogramChart histogram={bins(0, 100, 10)} outcomes={[0, 50, 100]} />,
    );
    expect(screen.getByText(/P\(outcome > 50\.0\)/)).toBeInTheDocument();

    // New run: domain shifts to [200, 300]; threshold must follow to 250, not stay at 50.
    rerender(<HistogramChart histogram={bins(200, 300, 10)} outcomes={[200, 250, 300]} />);
    expect(screen.getByText(/P\(outcome > 250\.0\)/)).toBeInTheDocument();
    expect(screen.queryByText(/P\(outcome > 50\.0\)/)).not.toBeInTheDocument();
  });
});
