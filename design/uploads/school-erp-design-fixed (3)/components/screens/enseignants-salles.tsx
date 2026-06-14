'use client'

import { useState } from 'react'
import PageHeader from '@/components/page-header'
import { Plus, Edit2, Trash2 } from 'lucide-react'
import DataTable from '@/components/data-table'
import Modal from '@/components/modal'
import FormField from '@/components/form-field'
import Tabs from '@/components/tabs'

interface Teacher {
  id: string
  firstName: string
  lastName: string
  speciality: string
  phone: string
  email: string
  hourlyRate: number
  subjects: string
}

interface Room {
  id: string
  code: string
  capacity: number
  type: string
  status: 'available' | 'maintenance'
}

export default function EnseignantsSalles() {
  const [activeTab, setActiveTab] = useState('teachers')
  const [isModalOpen, setIsModalOpen] = useState(false)

  const teachers: Teacher[] = [
    {
      id: '1',
      firstName: 'Siad',
      lastName: 'Mohammed',
      speciality: 'Mathématiques',
      phone: '0661234567',
      email: 'siad.mohammed@school.dz',
      hourlyRate: 3000,
      subjects: 'Mathématiques',
    },
    {
      id: '2',
      firstName: 'Aïcha',
      lastName: 'Benhamza',
      speciality: 'Français',
      phone: '0661234568',
      email: 'aicha.benhamza@school.dz',
      hourlyRate: 2500,
      subjects: 'Français',
    },
    {
      id: '3',
      firstName: 'Karim',
      lastName: 'Djamel',
      speciality: 'Anglais',
      phone: '0661234569',
      email: 'karim.djamel@school.dz',
      hourlyRate: 2500,
      subjects: 'Anglais',
    },
    {
      id: '4',
      firstName: 'Fatima',
      lastName: 'Saïdi',
      speciality: 'Physique-Chimie',
      phone: '0661234570',
      email: 'fatima.saidi@school.dz',
      hourlyRate: 3500,
      subjects: 'Physique-Chimie',
    },
    {
      id: '5',
      firstName: 'Youssef',
      lastName: 'Hadj',
      speciality: 'Histoire-Géographie',
      phone: '0661234571',
      email: 'youssef.hadj@school.dz',
      hourlyRate: 2000,
      subjects: 'Histoire-Géographie',
    },
  ]

  const rooms: Room[] = [
    { id: 'r1', code: 'A101', capacity: 35, type: 'Classe', status: 'available' },
    { id: 'r2', code: 'A102', capacity: 35, type: 'Classe', status: 'available' },
    { id: 'r3', code: 'A103', capacity: 35, type: 'Classe', status: 'maintenance' },
    { id: 'r4', code: 'A104', capacity: 30, type: 'Classe', status: 'available' },
    { id: 'r5', code: 'Lab-A', capacity: 25, type: 'Laboratoire', status: 'available' },
    { id: 'r6', code: 'Lab-B', capacity: 25, type: 'Laboratoire', status: 'available' },
    { id: 'r7', code: 'Inf-A', capacity: 20, type: 'Informatique', status: 'available' },
    { id: 'r8', code: 'Gym', capacity: 50, type: 'Gymnase', status: 'available' },
  ]

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Enseignants & Salles"
        subtitle="Gestion des enseignants et des salles"
        action={{
          label: activeTab === 'teachers' ? 'Ajouter un enseignant' : 'Ajouter une salle',
          onClick: () => setIsModalOpen(true),
        }}
      />

      <div className="flex-1 overflow-y-auto p-6">
        <Tabs
          defaultTab="teachers"
          tabs={[
            {
              id: 'teachers',
              label: 'Enseignants',
              content: (
                <div className="space-y-6">
                  {/* Stats */}
                  <div className="grid grid-cols-4 gap-4">
                    <div className="bg-muted rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-foreground">{teachers.length}</div>
                      <p className="text-sm text-muted-foreground">Enseignants</p>
                    </div>
                    <div className="bg-muted rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-primary">
                        {(
                          teachers.reduce((sum, t) => sum + t.hourlyRate, 0) / teachers.length
                        ).toLocaleString('fr-DZ')}{' '}
                        DA
                      </div>
                      <p className="text-sm text-muted-foreground">Tarif moyen/h</p>
                    </div>
                    <div className="bg-muted rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-status-green">
                        {teachers.filter((t) => t.hourlyRate >= 3000).length}
                      </div>
                      <p className="text-sm text-muted-foreground">Spécialistes</p>
                    </div>
                    <div className="bg-muted rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-foreground">{new Set(teachers.map((t) => t.speciality)).size}</div>
                      <p className="text-sm text-muted-foreground">Spécialités</p>
                    </div>
                  </div>

                  {/* Teachers table */}
                  <DataTable
                    columns={[
                      {
                        key: 'firstName',
                        label: 'Nom',
                        render: (value, row) => `${value} ${row.lastName}`,
                        width: '22%',
                      },
                      { key: 'speciality', label: 'Spécialité', width: '18%' },
                      { key: 'email', label: 'Email', width: '25%' },
                      { key: 'phone', label: 'Téléphone', width: '15%' },
                      {
                        key: 'hourlyRate',
                        label: 'Tarif/h',
                        render: (value) => `${(value as number).toLocaleString('fr-DZ')} DA`,
                        width: '12%',
                      },
                      {
                        key: 'id',
                        label: 'Actions',
                        render: () => (
                          <div className="flex gap-2">
                            <button className="p-1.5 text-muted-foreground hover:text-primary transition-colors rounded hover:bg-muted">
                              <Edit2 size={16} />
                            </button>
                            <button className="p-1.5 text-muted-foreground hover:text-status-red transition-colors rounded hover:bg-muted">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ),
                        width: '8%',
                      },
                    ]}
                    data={teachers}
                    keyField="id"
                  />
                </div>
              ),
            },
            {
              id: 'rooms',
              label: 'Salles',
              content: (
                <div className="space-y-6">
                  {/* Stats */}
                  <div className="grid grid-cols-4 gap-4">
                    <div className="bg-muted rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-foreground">{rooms.length}</div>
                      <p className="text-sm text-muted-foreground">Salles</p>
                    </div>
                    <div className="bg-muted rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-status-green">
                        {rooms.filter((r) => r.status === 'available').length}
                      </div>
                      <p className="text-sm text-muted-foreground">Disponibles</p>
                    </div>
                    <div className="bg-muted rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-status-yellow">
                        {rooms.filter((r) => r.status === 'maintenance').length}
                      </div>
                      <p className="text-sm text-muted-foreground">Maintenance</p>
                    </div>
                    <div className="bg-muted rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-foreground">
                        {rooms.reduce((sum, r) => sum + r.capacity, 0)}
                      </div>
                      <p className="text-sm text-muted-foreground">Capacité totale</p>
                    </div>
                  </div>

                  {/* Rooms table */}
                  <DataTable
                    columns={[
                      { key: 'code', label: 'Code', width: '15%' },
                      { key: 'type', label: 'Type', width: '20%' },
                      {
                        key: 'capacity',
                        label: 'Capacité',
                        render: (value) => `${value} places`,
                        width: '15%',
                      },
                      {
                        key: 'status',
                        label: 'Statut',
                        render: (value) => (
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              value === 'available'
                                ? 'bg-status-green/20 text-status-green'
                                : 'bg-status-yellow/20 text-status-yellow'
                            }`}
                          >
                            {value === 'available' ? 'Disponible' : 'Maintenance'}
                          </span>
                        ),
                        width: '20%',
                      },
                      {
                        key: 'id',
                        label: 'Actions',
                        render: () => (
                          <div className="flex gap-2">
                            <button className="p-1.5 text-muted-foreground hover:text-primary transition-colors rounded hover:bg-muted">
                              <Edit2 size={16} />
                            </button>
                            <button className="p-1.5 text-muted-foreground hover:text-status-red transition-colors rounded hover:bg-muted">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ),
                        width: '8%',
                      },
                    ]}
                    data={rooms}
                    keyField="id"
                  />
                </div>
              ),
            },
          ]}
        />
      </div>

      {/* Add Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={activeTab === 'teachers' ? 'Ajouter un enseignant' : 'Ajouter une salle'}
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
              Créer
            </button>
          </div>
        }
      >
        {activeTab === 'teachers' ? (
          <>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Prénom" required>
                <input
                  type="text"
                  placeholder="Ex: Siad"
                  className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </FormField>
              <FormField label="Nom" required>
                <input
                  type="text"
                  placeholder="Ex: Mohammed"
                  className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </FormField>
            </div>
            <FormField label="Spécialité" required>
              <input
                type="text"
                placeholder="Ex: Mathématiques"
                className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </FormField>
            <FormField label="Email" required>
              <input
                type="email"
                placeholder="ex@school.dz"
                className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Téléphone" required>
                <input
                  type="tel"
                  placeholder="0661234567"
                  className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </FormField>
              <FormField label="Tarif/heure (DA)" required>
                <input
                  type="number"
                  placeholder="3000"
                  className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </FormField>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Code" required>
                <input
                  type="text"
                  placeholder="Ex: A101"
                  className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </FormField>
              <FormField label="Capacité" required>
                <input
                  type="number"
                  placeholder="35"
                  className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </FormField>
            </div>
            <FormField label="Type" required>
              <select className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
                <option>Classe</option>
                <option>Laboratoire</option>
                <option>Informatique</option>
                <option>Gymnase</option>
              </select>
            </FormField>
            <FormField label="Statut" required>
              <select className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
                <option>Disponible</option>
                <option>Maintenance</option>
              </select>
            </FormField>
          </>
        )}
      </Modal>
    </div>
  )
}
