'use client'

import { Check } from 'lucide-react'

interface GridSelectorItem {
  id: string
  label: string
  value: string
}

interface GridSelectorProps {
  items: GridSelectorItem[]
  value: string[]
  onChange: (value: string[]) => void
  columns?: number
}

export default function GridSelector({
  items,
  value,
  onChange,
  columns = 3,
}: GridSelectorProps) {
  const toggle = (id: string) => {
    const newValue = value.includes(id) ? value.filter((v) => v !== id) : [...value, id]
    onChange(newValue)
  }

  return (
    <div className={`grid gap-3 grid-cols-${columns}`}>
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => toggle(item.id)}
          className={`p-3 rounded-lg border-2 transition-all text-center ${
            value.includes(item.id)
              ? 'border-primary bg-primary/10'
              : 'border-border bg-card hover:border-muted-foreground'
          }`}
        >
          <div className="flex items-center justify-center gap-2 mb-2">
            {value.includes(item.id) && <Check size={16} className="text-primary" />}
            <span className="text-sm font-medium text-foreground">{item.label}</span>
          </div>
          <span className="text-xs text-muted-foreground">{item.value}</span>
        </button>
      ))}
    </div>
  )
}
