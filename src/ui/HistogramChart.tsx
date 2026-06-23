import { useEffect, useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, ReferenceLine, ResponsiveContainer, Tooltip,
} from 'recharts';
import type { HistogramBin } from '../core/types';
import { probabilityAbove } from '../core/statistics';

interface Props {
  histogram: HistogramBin[];
  outcomes: number[];
}

export function HistogramChart({ histogram, outcomes }: Props) {
  const domain = useMemo(() => {
    if (histogram.length === 0) return { min: 0, max: 1 };
    return { min: histogram[0].x0, max: histogram[histogram.length - 1].x1 };
  }, [histogram]);

  const [threshold, setThreshold] = useState<number>(
    () => (domain.min + domain.max) / 2,
  );

  // Recenter the threshold whenever a new run changes the outcome domain.
  // `domain` is memoized on `histogram`, so this fires once per result, not per render.
  useEffect(() => {
    setThreshold((domain.min + domain.max) / 2);
  }, [domain]);

  const data = histogram.map((b) => ({ mid: (b.x0 + b.x1) / 2, count: b.count }));
  const prob = probabilityAbove(outcomes, threshold);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs text-slate-500">Distribution of outcomes</span>
        <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
          P(outcome &gt; {threshold.toFixed(1)}) = {(prob * 100).toFixed(1)}%
        </span>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data}>
          <XAxis
            dataKey="mid"
            type="number"
            domain={[domain.min, domain.max]}
            tickFormatter={(v) => Number(v).toFixed(0)}
            tick={{ fontSize: 10, fill: '#94a3b8' }}
          />
          <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
          <Tooltip
            formatter={(value) => [value, 'count']}
            labelFormatter={(label) => `~${Number(label).toFixed(1)}`}
          />
          <Bar dataKey="count" fill="#6366f1" radius={[2, 2, 0, 0]} />
          <ReferenceLine x={threshold} stroke="#ef4444" strokeDasharray="4 4" />
        </BarChart>
      </ResponsiveContainer>
      <input
        type="range"
        min={domain.min}
        max={domain.max}
        step={(domain.max - domain.min) / 200 || 1}
        value={threshold}
        onChange={(e) => setThreshold(Number(e.target.value))}
        className="mt-2 w-full accent-red-500"
      />
      <div className="flex justify-between text-[10px] text-slate-400">
        <span>{domain.min.toFixed(1)}</span>
        <span>drag to set threshold</span>
        <span>{domain.max.toFixed(1)}</span>
      </div>
    </div>
  );
}
