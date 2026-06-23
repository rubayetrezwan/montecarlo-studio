import {
  LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip,
} from 'recharts';
import type { ConvergencePoint } from '../core/types';

interface Props {
  points: ConvergencePoint[];
}

export function ConvergenceChart({ points }: Props) {
  return (
    <div>
      <p className="mb-2 text-xs text-slate-500">
        Running mean stabilizing as the number of trials grows
      </p>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={points}>
          <XAxis
            dataKey="trials"
            type="number"
            domain={['dataMin', 'dataMax']}
            tick={{ fontSize: 10, fill: '#94a3b8' }}
          />
          <YAxis
            domain={['auto', 'auto']}
            tick={{ fontSize: 10, fill: '#94a3b8' }}
            tickFormatter={(v) => Number(v).toFixed(1)}
          />
          <Tooltip
            formatter={(value) => [Number(value).toFixed(3), 'running mean']}
            labelFormatter={(label) => `${label} trials`}
          />
          <Line type="monotone" dataKey="mean" stroke="#6366f1" dot={false} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
