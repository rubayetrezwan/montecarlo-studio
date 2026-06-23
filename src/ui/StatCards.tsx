import type { SummaryStats } from '../core/types';

interface Props {
  summary: SummaryStats;
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (abs >= 1000 || (abs < 0.01 && abs > 0)) return n.toExponential(2);
  return n.toFixed(2);
}

export function StatCards({ summary }: Props) {
  const cards: { label: string; value: number; title?: string }[] = [
    { label: 'MEAN', value: summary.mean },
    { label: 'MEDIAN', value: summary.median },
    { label: 'STD', value: summary.std },
    { label: 'P5', value: summary.p5 },
    { label: 'P95', value: summary.p95 },
  ];
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {cards.map((c) => (
        <div
          key={c.label}
          className="rounded-lg border border-slate-200 bg-white p-2"
          title={`min ${fmt(summary.min)} · max ${fmt(summary.max)}`}
        >
          <div className="text-[9px] font-semibold tracking-wide text-slate-400">{c.label}</div>
          <div className="text-lg font-bold text-slate-900">{fmt(c.value)}</div>
        </div>
      ))}
    </div>
  );
}
