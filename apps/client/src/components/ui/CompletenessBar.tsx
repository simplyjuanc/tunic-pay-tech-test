interface Props {
  score: number
  label: string
}

export function CompletenessBar({ score, label }: Props) {
  const pct = Math.round(score * 100)
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500 w-32 shrink-0">{label}</span>
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full bg-blue-400 rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-400 w-8 text-right">{pct}%</span>
    </div>
  )
}
