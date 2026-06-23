import type { SensitivityItem } from '../core/types';

interface Props {
  items: SensitivityItem[];
}

export function SensitivityChart({ items }: Props) {
  if (items.length === 0) return <p className="text-sm text-slate-400">No data.</p>;
  const maxAbs = Math.max(...items.map((i) => Math.abs(i.correlation)), 0.0001);

  return (
    <div>
      <p className="mb-3 text-xs text-slate-500">
        Which input drives the most uncertainty in the output (correlation with result)
      </p>
      <div className="flex flex-col gap-2">
        {items.map((item) => {
          const frac = Math.abs(item.correlation) / maxAbs;
          const positive = item.correlation >= 0;
          return (
            <div key={item.variable} className="flex items-center gap-2 text-xs">
              <span className="w-24 shrink-0 truncate text-right text-slate-600">
                {item.variable}
              </span>
              <div className="relative h-5 flex-1">
                <div className="absolute left-1/2 top-0 h-full border-l border-slate-200" />
                <div
                  className={`absolute top-0 h-full ${positive ? 'rounded-r' : 'rounded-l'}`}
                  style={{
                    width: `${frac * 50}%`,
                    left: positive ? '50%' : undefined,
                    right: positive ? undefined : '50%',
                    backgroundColor: positive ? '#6366f1' : '#f97316',
                  }}
                />
              </div>
              <span className="w-12 shrink-0 tabular-nums text-slate-500">
                {item.correlation.toFixed(2)}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-slate-400">
        <span>← negative</span><span>positive →</span>
      </div>
    </div>
  );
}
