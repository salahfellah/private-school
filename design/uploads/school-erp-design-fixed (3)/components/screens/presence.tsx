'use client'

import { useState } from 'react'
import PageHeader from '@/components/page-header'
import { Calendar, Check, X, Sparkles } from 'lucide-react'

// Groups are per-subject. Attendance is taken one group at a time.
const SUBJECTS = [
  { name: 'Mathématiques', groups: ['M1', 'M2', 'M3'] },
  { name: 'Physique-Chimie', groups: ['P1', 'P2'] },
  { name: 'Français', groups: ['F1', 'F2'] },
  { name: 'Anglais', groups: ['A1'] },
]

// Roster per group (independent membership across subjects).
const ROSTERS: Record<string, { id: string; name: string }[]> = {
  M1: [
    { id: '1', name: 'Yassine Belkadi' },
    { id: '2', name: 'Sofiane Mansouri' },
    { id: '3', name: 'Lina Haddad' },
    { id: '4', name: 'Rania Toumi' },
  ],
  M2: [
    { id: '5', name: 'Amira Cherif' },
    { id: '6', name: 'Walid Bouzid' },
  ],
  P2: [
    { id: '1', name: 'Yassine Belkadi' },
    { id: '7', name: 'Nadia Salhi' },
  ],
}

export default function Presence() {
  const [subject, setSubject] = useState('Mathématiques')
  const [group, setGroup] = useState('M1')
  const [date, setDate] = useState('2024-01-15')
  const [supplementary, setSupplementary] = useState(false)
  const [status, setStatus] = useState<Record<string, boolean>>({})

  const groupsForSubject = SUBJECTS.find((s) => s.name === subject)?.groups ?? []
  const roster = ROSTERS[group] ?? []
  const presentCount = roster.filter((s) => status[s.id] !== false).length

  const setSubjectAndResetGroup = (name: string) => {
    setSubject(name)
    const first = SUBJECTS.find((s) => s.name === name)?.groups[0] ?? ''
    setGroup(first)
    setStatus({})
  }

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Présence" subtitle="Marquer la présence groupe par groupe" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Group-centric selector: subject -> its group -> date */}
        <div className="bg-card rounded-lg p-4 border border-border grid grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Matière</label>
            <select
              value={subject}
              onChange={(e) => setSubjectAndResetGroup(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {SUBJECTS.map((s) => (
                <option key={s.name}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Groupe</label>
            <select
              value={group}
              onChange={(e) => {
                setGroup(e.target.value)
                setStatus({})
              }}
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {groupsForSubject.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block flex items-center gap-1.5">
              <Calendar size={15} className="text-primary" /> Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {/* Supplementary toggle */}
        <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={supplementary}
            onChange={(e) => setSupplementary(e.target.checked)}
            className="rounded border-border"
          />
          <Sparkles size={15} className="text-primary" />
          Séance supplémentaire (hors emploi du temps — non décomptée des séances payées)
        </label>

        {/* Roster of the selected group */}
        <div className="bg-card rounded-lg border border-border overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-muted/40">
            <div>
              <p className="font-semibold text-foreground">
                Groupe {group} — {subject}
              </p>
              <p className="text-sm text-muted-foreground">
                {roster.length} élève{roster.length > 1 ? 's' : ''} · {presentCount} présent
                {presentCount > 1 ? 's' : ''}
              </p>
            </div>
            <button className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded hover:opacity-90 transition-opacity">
              Enregistrer
            </button>
          </div>

          {roster.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-muted-foreground">
              Aucun élève inscrit dans ce groupe.
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {roster.map((s) => {
                const present = status[s.id] !== false
                return (
                  <li key={s.id} className="flex items-center justify-between px-5 py-3">
                    <span className="text-sm font-medium text-foreground">{s.name}</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setStatus((p) => ({ ...p, [s.id]: true }))}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          present
                            ? 'bg-green-100 text-green-700'
                            : 'bg-muted text-muted-foreground hover:bg-muted/70'
                        }`}
                      >
                        <Check size={14} /> Présent
                      </button>
                      <button
                        onClick={() => setStatus((p) => ({ ...p, [s.id]: false }))}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          !present
                            ? 'bg-red-100 text-red-700'
                            : 'bg-muted text-muted-foreground hover:bg-muted/70'
                        }`}
                      >
                        <X size={14} /> Absent
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
