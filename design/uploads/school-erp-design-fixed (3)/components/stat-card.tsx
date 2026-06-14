import { TrendingUp } from 'lucide-react'

interface StatCardProps {
  label: string
  value: string
  trend: string
  trendUp: boolean
  details: string
}

export default function StatCard({ label, value, trend, trendUp, details }: StatCardProps) {
  return (
    <div className="bg-card rounded-lg border border-border p-6">
      <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold mb-2">{label}</p>
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <p className="text-3xl font-bold text-primary">{value}</p>
          <p className="text-xs text-muted-foreground mt-1">{details}</p>
        </div>
        <div className={`flex items-center gap-1 text-sm font-semibold ${trendUp ? 'text-green-600' : 'text-red-600'}`}>
          <TrendingUp className={`w-4 h-4 ${!trendUp && 'rotate-180'}`} />
          {trend}
        </div>
      </div>
    </div>
  )
}
