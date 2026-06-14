'use client'

import { ArrowRight, History, Plus } from 'lucide-react'
import PageHeader from '@/components/page-header'
import StatusBadge from '@/components/status-badge'

interface EnrolledGroup {
  id: string
  subject: string
  group: string
  monthlyPrice: number
  seancesLeft: number
  status: 'red' | 'yellow' | 'green'
}

interface Payment {
  id: string
  date: string
  amount: number
  status: 'OK' | 'Partiel'
}

interface AttendanceRecord {
  id: string
  date: string
  group: string
  subject: string
  present: boolean
}

const mockStudent = {
  id: '1',
  firstName: 'Yassine',
  lastName: 'Belkadi',
  email: 'yassine.belkadi@school.edu',
  phone: '+213 5XX XXX XXX',
  enrollment: '2024-09-15',
  totalPaid: '45 000 DA',
  // Independent per-subject membership: this student is in Maths group M1,
  // Physique group P2, and Anglais group A1 — unrelated cohorts.
  enrolledGroups: [
    { id: 'g1', subject: 'Mathématiques', group: 'M1', monthlyPrice: 15000, seancesLeft: 0, status: 'red' as const },
    { id: 'g2', subject: 'Physique-Chimie', group: 'P2', monthlyPrice: 18000, seancesLeft: 1, status: 'yellow' as const },
    { id: 'g3', subject: 'Anglais', group: 'A1', monthlyPrice: 10000, seancesLeft: 4, status: 'green' as const },
  ],
  payments: [
    { id: 'p1', date: '01/12/2024', amount: 15000, status: 'OK' as const },
    { id: 'p2', date: '15/11/2024', amount: 10000, status: 'Partiel' as const },
    { id: 'p3', date: '01/11/2024', amount: 20000, status: 'OK' as const },
  ],
  attendance: [
    { id: 'a1', date: '15/12/2024', group: 'M1', subject: 'Mathématiques', present: true },
    { id: 'a2', date: '14/12/2024', group: 'A1', subject: 'Anglais', present: true },
    { id: 'a3', date: '13/12/2024', group: 'P2', subject: 'Physique-Chimie', present: false },
  ],
}

export default function ProfilEleve() {
  return (
    <div className="flex flex-col h-full bg-background">
      <PageHeader title="Profil Élève" action={{ label: 'Ajouter', icon: Plus }} />

      <div className="flex-1 overflow-auto px-8 py-6">
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-card rounded-lg border border-border p-6">
            <div className="grid grid-cols-2 gap-8">
              <div>
                <h2 className="text-2xl font-semibold text-foreground">
                  {mockStudent.firstName} {mockStudent.lastName}
                </h2>
                <p className="text-sm text-muted-foreground mt-1">{mockStudent.email}</p>
                <p className="text-sm text-muted-foreground">{mockStudent.phone}</p>
              </div>
              <div className="text-right space-y-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Total payé</p>
                <p className="text-3xl font-bold text-primary">{mockStudent.totalPaid}</p>
              </div>
            </div>
          </div>

          {/* Enrolled Groups */}
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-4">Groupes inscrits</h3>
            <div className="space-y-3">
              {mockStudent.enrolledGroups.map((group) => (
                <div
                  key={group.id}
                  className="bg-card rounded-lg border border-border p-4 flex items-center justify-between hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{group.subject}</p>
                    <p className="text-sm text-muted-foreground">Groupe {group.group}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Tarif mensuel</p>
                      <p className="font-semibold text-foreground">{group.monthlyPrice.toLocaleString('fr-DZ')} DA</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        status={group.status}
                        label={
                          group.status === 'red'
                            ? 'Payant'
                            : group.status === 'yellow'
                              ? `${group.seancesLeft} séance`
                              : `${group.seancesLeft} séances`
                        }
                      />
                      <ArrowRight className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment History */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <History className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-semibold text-foreground">Historique des paiements</h3>
            </div>
            <div className="bg-card rounded-lg border border-border overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Montant</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {mockStudent.payments.map((payment) => (
                    <tr key={payment.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="px-6 py-3 text-sm text-foreground">{payment.date}</td>
                      <td className="px-6 py-3 text-sm font-medium text-foreground">{payment.amount.toLocaleString('fr-DZ')} DA</td>
                      <td className="px-6 py-3 text-sm">
                        <StatusBadge status={payment.status === 'OK' ? 'green' : 'partial'} label={payment.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Attendance History */}
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-4">Historique de présence</h3>
            <div className="bg-card rounded-lg border border-border overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Matière</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Groupe</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Présence</th>
                  </tr>
                </thead>
                <tbody>
                  {mockStudent.attendance.map((record) => (
                    <tr key={record.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="px-6 py-3 text-sm text-foreground">{record.date}</td>
                      <td className="px-6 py-3 text-sm text-foreground">{record.subject}</td>
                      <td className="px-6 py-3 text-sm text-muted-foreground">{record.group}</td>
                      <td className="px-6 py-3 text-sm">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                            record.present
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {record.present ? 'Présent' : 'Absent'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
