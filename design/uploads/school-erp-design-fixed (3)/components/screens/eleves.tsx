'use client'

import { useState } from 'react'
import PageHeader from '@/components/page-header'
import { Search, Plus, Edit2, Trash2 } from 'lucide-react'
import DataTable from '@/components/data-table'
import Modal from '@/components/modal'
import FormField from '@/components/form-field'
import StatusBadge from '@/components/status-badge'

interface Student {
  id: string
  firstName: string
  lastName: string
  matricule: string
  email: string
  phone: string
  groups: string
  paymentStatus: 'ok' | 'partial' | 'unpaid'
}

export default function Eleves() {
  const [searchQuery, setSearchQuery] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [filterGroup, setFilterGroup] = useState('all')

  const students: Student[] = [
    {
      id: '1',
      firstName: 'Karim',
      lastName: 'Benali',
      matricule: 'K001',
      email: 'karim.benali@school.dz',
      phone: '0661234567',
      groups: '3AS1, 3AS2',
      paymentStatus: 'ok',
    },
    {
      id: '2',
      firstName: 'Fatima',
      lastName: 'Saïdi',
      matricule: 'K002',
      email: 'fatima.saidi@school.dz',
      phone: '0661234568',
      groups: '3AS1',
      paymentStatus: 'partial',
    },
    {
      id: '3',
      firstName: 'Mohammed',
      lastName: 'Hadj',
      matricule: 'K003',
      email: 'mohammed.hadj@school.dz',
      phone: '0661234569',
      groups: '3AS2, Anglais',
      paymentStatus: 'unpaid',
    },
    {
      id: '4',
      firstName: 'Amira',
      lastName: 'Bouhali',
      matricule: 'K004',
      email: 'amira.bouhali@school.dz',
      phone: '0661234570',
      groups: '3AS1',
      paymentStatus: 'ok',
    },
    {
      id: '5',
      firstName: 'Samir',
      lastName: 'Djamel',
      matricule: 'K005',
      email: 'samir.djamel@school.dz',
      phone: '0661234571',
      groups: '2AS',
      paymentStatus: 'partial',
    },
  ]

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.matricule.toLowerCase().includes(searchQuery.toLowerCase())

    return matchesSearch
  })

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Élèves"
        subtitle="Gestion de la liste des élèves"
        action={{
          label: 'Ajouter un élève',
          onClick: () => setIsModalOpen(true),
        }}
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Search bar */}
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 text-muted-foreground" size={18} />
            <input
              type="text"
              placeholder="Chercher par nom, prénom ou matricule..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <select
            value={filterGroup}
            onChange={(e) => setFilterGroup(e.target.value)}
            className="px-4 py-2 border border-border rounded-lg bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">Tous les groupes</option>
            <option value="3as1">3AS1</option>
            <option value="3as2">3AS2</option>
            <option value="2as">2AS</option>
          </select>
        </div>

        {/* Students table */}
        <DataTable
          columns={[
            { key: 'matricule', label: 'Matricule', width: '12%' },
            {
              key: 'firstName',
              label: 'Prénom',
              render: (value, row) => `${value} ${row.lastName}`,
              width: '20%',
            },
            { key: 'email', label: 'Email', width: '25%' },
            { key: 'phone', label: 'Téléphone', width: '15%' },
            { key: 'groups', label: 'Groupes', width: '15%' },
            {
              key: 'paymentStatus',
              label: 'Paiement',
              render: (value) => (
                <StatusBadge
                  status={value === 'ok' ? 'paid' : value === 'partial' ? 'partial' : 'unpaid'}
                  label={value === 'ok' ? 'Payé' : value === 'partial' ? 'Partiel' : 'Non payé'}
                />
              ),
              width: '13%',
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
          data={filteredStudents}
          keyField="id"
        />
      </div>

      {/* Add Student Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Ajouter un élève"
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
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Prénom" required>
            <input
              type="text"
              placeholder="Ex: Karim"
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </FormField>
          <FormField label="Nom" required>
            <input
              type="text"
              placeholder="Ex: Benali"
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </FormField>
        </div>
        <FormField label="Email" required>
          <input
            type="email"
            placeholder="ex@school.dz"
            className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </FormField>
        <FormField label="Téléphone">
          <input
            type="tel"
            placeholder="0661234567"
            className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </FormField>
        <FormField label="Groupes" required>
          <select className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
            <option>Sélectionner des groupes...</option>
            <option>3AS1</option>
            <option>3AS2</option>
            <option>2AS</option>
          </select>
        </FormField>
      </Modal>
    </div>
  )
}
