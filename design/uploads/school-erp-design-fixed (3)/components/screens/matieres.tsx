'use client'

import { useState } from 'react'
import PageHeader from '@/components/page-header'
import { Plus, Edit2, Trash2, ChevronDown, Users } from 'lucide-react'
import Modal from '@/components/modal'
import FormField from '@/components/form-field'

// A group belongs to ONE subject. Group names are scoped to their subject:
// Maths has M1/M2/M3, Physique has P1/P2 — they are different cohorts.
// A student enrolled in Maths M1 is NOT automatically in Physique P1.
interface Group {
  id: string
  name: string
  sessionsPerWeek: number
  students: number
}

interface Subject {
  id: string
  name: string
  code: string
  monthlyPrice: number
  teacher: string
  level: string
  groups: Group[]
}

export default function Matieres() {
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false)
  const [groupModalSubject, setGroupModalSubject] = useState<Subject | null>(null)
  const [openId, setOpenId] = useState<string | null>('1')

  const subjects: Subject[] = [
    {
      id: '1',
      name: 'Mathématiques',
      code: 'MAT',
      monthlyPrice: 15000,
      teacher: 'Dr. Siad Mohammed',
      level: 'Tous les niveaux',
      groups: [
        { id: 'm1', name: 'M1', sessionsPerWeek: 2, students: 12 },
        { id: 'm2', name: 'M2', sessionsPerWeek: 2, students: 15 },
        { id: 'm3', name: 'M3', sessionsPerWeek: 3, students: 10 },
      ],
    },
    {
      id: '2',
      name: 'Physique-Chimie',
      code: 'PHY',
      monthlyPrice: 18000,
      teacher: 'Pr. Fatima Saïdi',
      level: '2ème et 3ème AS',
      groups: [
        { id: 'p1', name: 'P1', sessionsPerWeek: 2, students: 14 },
        { id: 'p2', name: 'P2', sessionsPerWeek: 2, students: 11 },
      ],
    },
    {
      id: '3',
      name: 'Français',
      code: 'FRA',
      monthlyPrice: 12000,
      teacher: 'Pr. Aïcha Benhamza',
      level: '2ème et 3ème AS',
      groups: [
        { id: 'f1', name: 'F1', sessionsPerWeek: 2, students: 16 },
        { id: 'f2', name: 'F2', sessionsPerWeek: 1, students: 13 },
      ],
    },
    {
      id: '4',
      name: 'Anglais',
      code: 'ANG',
      monthlyPrice: 10000,
      teacher: 'Mr. Karim Djamel',
      level: 'Tous les niveaux',
      groups: [{ id: 'a1', name: 'A1', sessionsPerWeek: 1, students: 20 }],
    },
  ]

  const totalGroups = subjects.reduce((sum, s) => sum + s.groups.length, 0)

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Matières"
        subtitle="Chaque matière a ses propres groupes (ex: Maths → M1, M2, M3)"
        action={{
          label: 'Ajouter une matière',
          onClick: () => setIsSubjectModalOpen(true),
        }}
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Stats cards */}
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-card rounded-lg p-4 border border-border">
            <div className="text-2xl font-bold text-foreground">{subjects.length}</div>
            <p className="text-sm text-muted-foreground">Matières au total</p>
          </div>
          <div className="bg-card rounded-lg p-4 border border-border">
            <div className="text-2xl font-bold text-foreground">{totalGroups}</div>
            <p className="text-sm text-muted-foreground">Groupes au total</p>
          </div>
          <div className="bg-card rounded-lg p-4 border border-border">
            <div className="text-2xl font-bold text-foreground">
              {new Set(subjects.map((s) => s.teacher)).size}
            </div>
            <p className="text-sm text-muted-foreground">Enseignants</p>
          </div>
          <div className="bg-card rounded-lg p-4 border border-border">
            <div className="text-2xl font-bold text-primary">
              {subjects.reduce((sum, s) => sum + s.groups.reduce((g, x) => g + x.students, 0), 0)}
            </div>
            <p className="text-sm text-muted-foreground">Élèves inscrits</p>
          </div>
        </div>

        {/* Subjects, each expanding to show ITS OWN groups */}
        <div className="space-y-3">
          {subjects.map((subject) => {
            const isOpen = openId === subject.id
            return (
              <div key={subject.id} className="bg-card border border-border rounded-lg overflow-hidden">
                {/* Subject header */}
                <button
                  onClick={() => setOpenId(isOpen ? null : subject.id)}
                  className="w-full px-5 py-4 flex items-center justify-between hover:bg-muted/50 transition-colors text-left"
                >
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center justify-center min-w-12 px-2 py-1 rounded-md bg-primary/10 text-primary text-xs font-bold">
                      {subject.code}
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">{subject.name}</p>
                      <p className="text-sm text-muted-foreground">{subject.teacher}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Tarif mensuel</p>
                      <p className="font-semibold text-foreground">
                        {subject.monthlyPrice.toLocaleString('fr-DZ')} DA
                      </p>
                    </div>
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-muted text-xs font-medium text-muted-foreground">
                      {subject.groups.length} groupe{subject.groups.length > 1 ? 's' : ''}
                    </span>
                    <ChevronDown
                      size={20}
                      className={`text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </div>
                </button>

                {/* Groups belonging to THIS subject */}
                {isOpen && (
                  <div className="px-5 py-4 border-t border-border bg-muted/30">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm font-medium text-foreground">
                        Groupes de {subject.name}
                      </p>
                      <button
                        onClick={() => setGroupModalSubject(subject)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary border border-primary/30 rounded-md hover:bg-primary/10 transition-colors"
                      >
                        <Plus size={14} />
                        Ajouter un groupe
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {subject.groups.map((group) => (
                        <div
                          key={group.id}
                          className="bg-card border border-border rounded-lg p-3 flex flex-col gap-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-foreground">{group.name}</span>
                            <div className="flex gap-1">
                              <button className="p-1 text-muted-foreground hover:text-primary transition-colors rounded hover:bg-muted">
                                <Edit2 size={14} />
                              </button>
                              <button className="p-1 text-muted-foreground hover:text-status-red transition-colors rounded hover:bg-muted">
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Users size={13} /> {group.students} élèves
                            </span>
                            <span>{group.sessionsPerWeek} séances/sem.</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Add Subject Modal — defines the subject AND its initial groups (no shared pool) */}
      <Modal
        isOpen={isSubjectModalOpen}
        onClose={() => setIsSubjectModalOpen(false)}
        title="Ajouter une matière"
        actions={
          <div className="flex gap-3">
            <button
              onClick={() => setIsSubjectModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={() => setIsSubjectModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded hover:opacity-90 transition-opacity"
            >
              Créer
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Code" required>
            <input
              type="text"
              placeholder="Ex: MAT"
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </FormField>
          <FormField label="Nom" required>
            <input
              type="text"
              placeholder="Ex: Mathématiques"
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </FormField>
        </div>
        <FormField label="Enseignant" required>
          <select className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
            <option>Sélectionner un enseignant...</option>
            <option>Dr. Siad Mohammed</option>
            <option>Pr. Aïcha Benhamza</option>
            <option>Mr. Karim Djamel</option>
            <option>Pr. Fatima Saïdi</option>
          </select>
        </FormField>
        <FormField label="Tarif mensuel (DA)" required>
          <input
            type="number"
            placeholder="Ex: 15000"
            className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </FormField>
        <FormField label="Groupes initiaux">
          <input
            type="text"
            placeholder="Ex: M1, M2, M3"
            className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Propres à cette matière. Vous pourrez en ajouter d'autres ensuite.
          </p>
        </FormField>
      </Modal>

      {/* Add Group Modal — always scoped to a specific subject */}
      <Modal
        isOpen={groupModalSubject !== null}
        onClose={() => setGroupModalSubject(null)}
        title={groupModalSubject ? `Ajouter un groupe — ${groupModalSubject.name}` : 'Ajouter un groupe'}
        actions={
          <div className="flex gap-3">
            <button
              onClick={() => setGroupModalSubject(null)}
              className="px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={() => setGroupModalSubject(null)}
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded hover:opacity-90 transition-opacity"
            >
              Créer
            </button>
          </div>
        }
      >
        <div className="bg-muted rounded p-3 text-sm text-muted-foreground mb-2">
          Ce groupe appartient à <span className="font-medium text-foreground">{groupModalSubject?.name}</span>.
          Ses élèves sont indépendants des groupes des autres matières.
        </div>
        <FormField label="Nom du groupe" required>
          <input
            type="text"
            placeholder={groupModalSubject ? `Ex: ${groupModalSubject.code === 'MAT' ? 'M4' : groupModalSubject.groups[0]?.name}` : 'Ex: M1'}
            className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </FormField>
        <FormField label="Séances par semaine" required>
          <input
            type="number"
            placeholder="Ex: 2"
            className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </FormField>
      </Modal>
    </div>
  )
}
