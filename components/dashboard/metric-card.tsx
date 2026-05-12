type MetricCardProps = {
  label: string
  value: string | number
  barWidth?: string
}

export function MetricCard({ label, value, barWidth = "55%" }: MetricCardProps) {
  return (
    <div className="group rounded-3xl border border-border/60 bg-card/90 p-5 shadow-[0_1px_0_0_rgba(255,255,255,0.6)_inset,0_12px_28px_-22px_rgba(15,23,42,0.3)] transition hover:-translate-y-0.5 hover:shadow-[0_1px_0_0_rgba(255,255,255,0.65)_inset,0_24px_38px_-24px_rgba(15,23,42,0.45)]">
      <div className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">{label}</div>
      <div className="mt-2 text-3xl font-semibold tabular-nums text-foreground">{value}</div>
      <div className="mt-3 h-1.5 w-full rounded-full bg-secondary">
        <div className="h-1.5 rounded-full bg-primary transition-all group-hover:w-full" style={{ width: barWidth }} />
      </div>
    </div>
  )
}
