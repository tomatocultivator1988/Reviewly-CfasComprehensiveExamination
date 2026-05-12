type RevieweeStatsProps = {
  categoriesCount: number
  examsAvailable: number
  lastScoreLabel: string
}

export function RevieweeStats({ categoriesCount, examsAvailable, lastScoreLabel }: RevieweeStatsProps) {
  const items = [
    { label: "Exam categories", value: categoriesCount },
    { label: "Exams you can take", value: examsAvailable },
    { label: "Last exam score", value: lastScoreLabel },
  ]

  return (
    <section aria-label="Overview">
      <h2 className="text-sm font-medium text-muted-foreground">Overview</h2>
      <ul className="mt-4 divide-y divide-border rounded-2xl border border-border/60 bg-card">
        {items.map((item) => (
          <li key={item.label} className="flex items-center justify-between gap-4 px-4 py-4 first:rounded-t-2xl last:rounded-b-2xl sm:px-5">
            <span className="text-sm text-foreground">{item.label}</span>
            <span className="text-lg font-semibold tabular-nums text-foreground">{item.value}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
