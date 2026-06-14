'use client'

import { ChevronDown } from 'lucide-react'
import { useState } from 'react'

interface AccordionItem {
  id: string
  title: string
  content: React.ReactNode
}

interface AccordionProps {
  items: AccordionItem[]
  defaultOpen?: string
}

export default function Accordion({ items, defaultOpen }: AccordionProps) {
  const [openId, setOpenId] = useState<string | null>(defaultOpen || null)

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item.id} className="border border-border rounded-lg">
          <button
            onClick={() => setOpenId(openId === item.id ? null : item.id)}
            className="w-full px-4 py-3 flex items-center justify-between hover:bg-muted transition-colors"
          >
            <span className="font-medium text-foreground">{item.title}</span>
            <ChevronDown
              size={20}
              className={`text-muted-foreground transition-transform ${
                openId === item.id ? 'rotate-180' : ''
              }`}
            />
          </button>
          {openId === item.id && (
            <div className="px-4 py-3 border-t border-border bg-muted/50">{item.content}</div>
          )}
        </div>
      ))}
    </div>
  )
}
