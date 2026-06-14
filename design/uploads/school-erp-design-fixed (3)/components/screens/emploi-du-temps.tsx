'use client'

import { useState } from 'react'
import PageHeader from '@/components/page-header'
import Modal from '@/components/modal'
import FormField from '@/components/form-field'

interface TimeSlot {
  id: string
  day: string
  time: string
  subject: string
  group: string
  room: string
  teacher: string
}

type ViewMode = 'all' | 'group' | 'teacher' | 'subject' | 'student'

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
const TIMES = ['08:00-09:30', '09:45-11:15', '13:30-15:00', '15:15-16:45']

const SLOTS: TimeSlot[] = [
  { id: '1', day: 'Lundi', time: '08:00-09:30', subject: 'Mathématiques', group: 'M1', room: 'A101', teacher: 'Dr. Siad Mohammed' },
  { id: '2', day: 'Lundi', time: '08:00-09:30', subject: 'Physique-Chimie', group: 'P1', room: 'Lab-A', teacher: 'Pr. Fatima Saïdi' },
  { id: '3', day: 'Lundi', time: '09:45-11:15', subject: 'Français', group: 'F1', room: 'A102', teacher: 'Pr. Aïcha Benhamza' },
  { id: '4', day: 'Lundi', time: '13:30-15:00', subject: 'Anglais', group: 'A1', room: 'A103', teacher: 'Mr. Karim Djamel' },
  { id: '5', day: 'Mardi', time: '08:00-09:30', subject: 'Mathématiques', group: 'M2', room: 'A101', teacher: 'Dr. Siad Mohammed' },
  { id: '6', day: 'Mardi', time: '09:45-11:15', subject: 'Physique-Chimie', group: 'P2', room: 'Lab-A', teacher: 'Pr. Fatima Saïdi' },
  { id: '7', day: 'Mardi', time: '13:30-15:00', subject: 'Français', group: 'F2', room: 'A102', teacher: 'Pr. Aïcha Benhamza' },
  { id: '8', day: 'Mercredi', time: '08:00-09:30', subject: 'Mathématiques', group: 'M1', room: 'A101', teacher: 'Dr. Siad Mohammed' },
  { id: '9', day: 'Mercredi', time: '09:45-11:15', subject: 'Anglais', group: 'A1', room: 'A103', teacher: 'Mr. Karim Djamel' },
  { id: '10', day: 'Jeudi', time: '08:00-09:30', subject: 'Mathématiques', group: 'M3', room: 'A104', teacher: 'Dr. Siad Mohammed' },
  { id: '11', day: 'Jeudi', time: '13:30-15:00', subject: 'Physique-Chimie', group: 'P1', room: 'Lab-A', teacher: 'Pr. Fatima Saïdi' },
  { id: '12', day: 'Samedi', time: '09:45-11:15', subject: 'Français', group: 'F1', room: 'A102', teacher: 'Pr. Aïcha Benhamza' },
]

const GROUPS = ['M1', 'M2', 'M3', 'P1', 'P2', 'F1', 'F2', 'A1']
const TEACHERS = ['Dr. Siad Mohammed', 'Pr. Fatima Saïdi', 'Pr. Aïcha Benhamza', 'Mr. Karim Djamel']
const SUBJECTS = ['Mathématiques', 'Physique-Chimie', 'Français', 'Anglais']

// A student's groups are independent per subject; their timetable is the union.
const STUDENTS: Record<string, { label: string; groups: string[] }> = {
  yassine: { label: 'Yassine Belkadi', groups: ['M1', 'P2', 'A1'] },
  amira: { label: 'Amira Cherif', groups: ['M2', 'F1'] },
  sofiane: { label: 'Sofiane Mansouri', groups: ['P1', 'M1', 'F2'] },
}

const VIEWS: { id: ViewMode; label: string }[] = [
  { id: 'all', label: 'Tout' },
  { id: 'group', label: 'Par groupe' },
  { id: 'teacher', label: 'Par enseignant' },
  { id: 'subject', label: 'Par matière' },
  { id: 'student', label: 'Par étudiant' },
]

export default function EmploiDuTemps() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [view, setView] = useState<ViewMode>('all')
  const [group, setGroup] = useState('M1')
  const [teacher, setTeacher] = useState(TEACHERS[0])
  const [subject, setSubject] = useState(SUBJECTS[0])
  const [student, setStudent] = useState('yassine')

  const matches = (s: TimeSlot) => {
    switch (view) {
      case 'group':
        return s.group === group
      case 'teacher':
        return s.teacher === teacher
      case 'subject':
        return s.subject === subject
      case 'student':
        return STUDENTS[student].groups.includes(s.group)
      default:
        return true
    }
  }

  const cellSlots = (day: string, time: string) =>
    SLOTS.filter((s) => s.day === day && s.time === time && matches(s))

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Emploi du temps"
        subtitle="Vue globale ou filtrée par groupe, enseignant, matière ou étudiant"
        action={{ label: 'Ajouter un créneau', onClick: () => setIsModalOpen(true) }}
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* View selector + contextual filter */}
        <div className="bg-card rounded-lg p-4 border border-border space-y-4">
          <div className="flex flex-wrap gap-2">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                onClick={() => setView(v.id)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  view === v.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-foreground hover:bg-muted/70'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          {view !== 'all' && (
            <div className="max-w-xs">
              {view === 'group' && (
                <select
                  value={group}
                  onChange={(e) => setGroup(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {GROUPS.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              )}
              {view === 'teacher' && (
                <select
                  value={teacher}
                  onChange={(e) => setTeacher(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {TEACHERS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              )}
              {view === 'subject' && (
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              )}
              {view === 'student' && (
                <select
                  value={student}
                  onChange={(e) => setStudent(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {Object.entries(STUDENTS).map(([id, s]) => (
                    <option key={id} value={id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {view === 'student' && (
            <p className="text-sm text-muted-foreground">
              Emploi du temps réuni des groupes de {STUDENTS[student].label} :{' '}
              <span className="font-medium text-foreground">{STUDENTS[student].groups.join(', ')}</span>
            </p>
          )}
        </div>

        {/* Grid */}
        <div className="bg-card rounded-lg p-4 border border-border overflow-x-auto">
          <table className="w-full text-sm border-separate border-spacing-0">
            <thead>
              <tr>
                <th className="px-3 py-3 text-left font-semibold text-foreground w-24">Heure</th>
                {DAYS.map((day) => (
                  <th key={day} className="px-3 py-3 text-center font-semibold text-foreground">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TIMES.map((time) => (
                <tr key={time}>
                  <td className="px-3 py-2 align-top font-medium text-muted-foreground">{time}</td>
                  {DAYS.map((day) => {
                    const slots = cellSlots(day, time)
                    return (
                      <td key={`${day}-${time}`} className="px-1.5 py-1.5 align-top border-l border-border min-w-36">
                        {slots.length === 0 ? (
                          <button
                            onClick={() => setIsModalOpen(true)}
                            className="w-full h-14 text-muted-foreground hover:text-primary hover:bg-muted/50 transition-colors rounded"
                          >
                            +
                          </button>
                        ) : (
                          <div className="space-y-1.5">
                            {slots.map((s) => (
                              <div
                                key={s.id}
                                className="bg-primary/10 border border-primary/40 rounded-md p-2 cursor-pointer hover:bg-primary/20 transition-colors text-left"
                                onClick={() => setIsModalOpen(true)}
                              >
                                <p className="font-semibold text-primary text-xs leading-tight">{s.subject}</p>
                                <p className="text-[11px] text-foreground mt-0.5">
                                  {s.group} · {s.room}
                                </p>
                                <p className="text-[11px] text-muted-foreground truncate">{s.teacher}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-muted rounded-lg p-4 text-sm text-muted-foreground">
          Vue <span className="font-semibold text-foreground">{VIEWS.find((v) => v.id === view)?.label}</span>.
          En vue « Tout », une même case peut contenir plusieurs cours en parallèle (groupes/salles différents).
          Cliquez un créneau pour le modifier, ou « + » pour en ajouter un.
        </div>
      </div>

      {/* Add/Edit Slot Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Ajouter un créneau"
        actions={
          <div className="flex gap-3">
            <button
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded hover:opacity-90 transition-opacity"
            >
              Ajouter
            </button>
          </div>
        }
      >
        <FormField label="Matière" required>
          <select className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
            {SUBJECTS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Groupe (de cette matière)" required>
          <select className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
            <option>M1</option>
            <option>M2</option>
            <option>M3</option>
          </select>
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Jour" required>
            <select className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
              {DAYS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </FormField>
          <FormField label="Heure" required>
            <select className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
              {TIMES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </FormField>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Salle" required>
            <input
              type="text"
              placeholder="Ex: A101"
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </FormField>
          <FormField label="Enseignant" required>
            <select className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
              {TEACHERS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </FormField>
        </div>
      </Modal>
    </div>
  )
}
