import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

type StatCardProps = {
  label: string;
  value: string;
  delta?: number | null;
  deltaLabel?: string;
};

export function StatCard({ label, value, delta = null, deltaLabel = "vs last week" }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-ink tabular-nums">
        {value}
      </p>
      <div className="mt-2 flex items-center gap-1.5 text-xs">
        {delta === null || delta === 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2 py-0.5 font-medium text-muted">
            <Minus className="h-3 w-3" /> No change
          </span>
        ) : delta > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-success-bg px-2 py-0.5 font-medium text-success">
            <ArrowUpRight className="h-3 w-3" /> +{delta.toFixed(1)}%
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-danger-bg px-2 py-0.5 font-medium text-danger">
            <ArrowDownRight className="h-3 w-3" /> {delta.toFixed(1)}%
          </span>
        )}
        <span className="text-muted">{deltaLabel}</span>
      </div>
    </div>
  );
}
