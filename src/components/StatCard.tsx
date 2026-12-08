import type { LucideIcon } from 'lucide-react'

interface StatCardProps {
  title: string
  value: number | string
  icon: LucideIcon
  color?: string
  description?: string
}

export default function StatCard({
  title,
  value,
  icon: Icon,
  color = '#c9a45c',
  description,
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-wow-border bg-wow-card p-4 transition-colors hover:border-wow-gold/30">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-wow-muted">
          {title}
        </p>

        <div
          className="rounded-lg p-2.5"
          style={{
            backgroundColor: `${color}15`,
            color,
          }}
        >
          <Icon size={21} />
        </div>
      </div>

      <p
        className="text-2xl font-bold tabular-nums"
        style={{ color }}
      >
        {value}
      </p>

      {description && (
        <p className="mt-2 text-xs text-wow-muted">
          {description}
        </p>
      )}
    </div>
  )
}
