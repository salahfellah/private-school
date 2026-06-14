'use client'

import { AlertCircle, AlertTriangle, CheckCircle, Plus } from 'lucide-react'
import PageHeader from '@/components/page-header'
import StatusBadge from '@/components/status-badge'

interface StudentAlert {
  id: string
  name: string
  status: 'red' | 'yellow'
  seancesLeft: number
}

interface TimeSlot {
  id: string
  time: string
  subject: string
  group: string
  room: string
  teacher: string
  alerts: StudentAlert[]
  hasAlerts: boolean
}

const mockSlots: TimeSlot[] = [
  {
    id: '1',
    time: '08:00 - 09:00',
    subject: 'Mathématiques',
    group: 'Terminale S1',
    room: 'Salle 102',
    teacher: 'M. Bouhali',
    alerts: [
      { id: 'a1', name: 'Amina Seghir', status: 'red', seancesLeft: 0 },
      { id: 'a2', name: 'Karim Abdi', status: 'red', seancesLeft: 0 },
      { id: 'a3', name: 'Fatima Nouri', status: 'yellow', seancesLeft: 1 },
    ],
    hasAlerts: true,
  },
  {
    id: '2',
    time: '09:15 - 10:15',
    subject: 'Français',
    group: 'Première L1',
    room: 'Salle 201',
    teacher: 'Mme Hamza',
    alerts: [],
    hasAlerts: false,
  },
  {
    id: '3',
    time: '10:30 - 11:30',
    subject: 'Sciences Physiques',
    group: 'Terminale S2',
    room: 'Labo 1',
    teacher: 'M. Messaoud',
    alerts: [
      { id: 'b1', name: 'Youssef Lebied', status: 'yellow', seancesLeft: 1 },
    ],
    hasAlerts: true,
  },
]

export default function TableauDuJour() {
  return (
    <div className="flex flex-col h-full bg-background">
      <PageHeader title="Tableau du jour" action={{ label: 'Ajouter', icon: Plus }} />

      <div className="flex-1 overflow-auto px-8 py-6">
        <div className="space-y-6">
          {mockSlots.map((slot) => (
            <div key={slot.id} className="bg-card rounded-lg border border-border overflow-hidden hover:shadow-md transition-shadow">
              {/* Slot Header */}
              <div className="bg-primary/5 px-6 py-4 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-6 flex-1">
                  <div className="min-w-fit">
                    <p className="text-sm font-semibold text-foreground">{slot.time}</p>
                  </div>
                  <div className="flex-1 grid grid-cols-3 gap-6">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Matière</p>
                      <p className="font-medium text-foreground">{slot.subject}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Groupe</p>
                      <p className="font-medium text-foreground">{slot.group}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Salle</p>
                      <p className="font-medium text-foreground">{slot.room}</p>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  {!slot.hasAlerts && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-medium">
                      <CheckCircle className="w-3.5 h-3.5" />
                      RAS
                    </span>
                  )}
                </div>
              </div>

              {/* Alerts */}
              {slot.hasAlerts && (
                <div className="divide-y divide-border">
                  {/* Red alerts first */}
                  {slot.alerts
                    .filter((a) => a.status === 'red')
                    .map((student) => (
                      <div
                        key={student.id}
                        className="px-6 py-3 flex items-center justify-between hover:bg-red-50 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                          <div>
                            <p className="font-medium text-foreground">{student.name}</p>
                            <p className="text-xs text-muted-foreground">0 séance restante</p>
                          </div>
                        </div>
                        <StatusBadge status="red" label="À payer" />
                      </div>
                    ))}

                  {/* Yellow alerts */}
                  {slot.alerts
                    .filter((a) => a.status === 'yellow')
                    .map((student) => (
                      <div
                        key={student.id}
                        className="px-6 py-3 flex items-center justify-between hover:bg-yellow-50 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <AlertTriangle className="w-4 h-4 text-yellow-600 flex-shrink-0" />
                          <div>
                            <p className="font-medium text-foreground">{student.name}</p>
                            <p className="text-xs text-muted-foreground">1 séance restante</p>
                          </div>
                        </div>
                        <StatusBadge status="yellow" label="1 séance" />
                      </div>
                    ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
