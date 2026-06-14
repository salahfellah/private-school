import { LucideIcon } from 'lucide-react'

interface PageHeaderProps {
  title: string
  action?: {
    label: string
    icon: LucideIcon
  }
}

export default function PageHeader({ title, action }: PageHeaderProps) {
  const ActionIcon = action?.icon

  return (
    <header className="border-b border-border bg-card px-8 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
        {action && (
          <button className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium">
            {ActionIcon && <ActionIcon className="w-4 h-4" />}
            {action.label}
          </button>
        )}
      </div>
    </header>
  )
}
