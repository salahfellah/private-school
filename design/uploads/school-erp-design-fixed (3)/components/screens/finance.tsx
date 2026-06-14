'use client'

import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '@/components/page-header'
import StatCard from '@/components/stat-card'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts'

const monthData = [
  { month: 'Jun', collected: 185000, earned: 250000 },
  { month: 'Jul', collected: 220000, earned: 280000 },
  { month: 'Aug', collected: 195000, earned: 260000 },
  { month: 'Sep', collected: 245000, earned: 310000 },
  { month: 'Oct', collected: 275000, earned: 340000 },
  { month: 'Nov', collected: 305000, earned: 380000 },
]

const subjectRevenue = [
  { subject: 'Mathématiques', revenue: 450000 },
  { subject: 'Français', revenue: 320000 },
  { subject: 'Anglais', revenue: 285000 },
  { subject: 'Sciences', revenue: 310000 },
]

const teacherData = [
  { id: 1, name: 'M. Bouhali', subject: 'Mathématiques', students: 18, salary: 285000 },
  { id: 2, name: 'Mme Hamza', subject: 'Français', students: 15, salary: 210000 },
  { id: 3, name: 'M. Messaoud', subject: 'Sciences', students: 16, salary: 224000 },
  { id: 4, name: 'Mme Zaki', subject: 'Anglais', students: 14, salary: 196000 },
]

export default function Finance() {
  const [currentMonth, setCurrentMonth] = useState(5) // November

  const months = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']

  return (
    <div className="flex flex-col h-full bg-background">
      <PageHeader title="Finance" action={{ label: 'Ajouter', icon: Plus }} />

      <div className="flex-1 overflow-auto px-8 py-6">
        <div className="space-y-6">
          {/* Month Selector */}
          <div className="flex items-center justify-between bg-card rounded-lg border border-border p-4">
            <button
              onClick={() => setCurrentMonth(Math.max(0, currentMonth - 1))}
              disabled={currentMonth === 0}
              className="p-2 hover:bg-muted rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="text-lg font-semibold text-foreground min-w-40 text-center">{months[currentMonth]} 2024</h2>
            <button
              onClick={() => setCurrentMonth(Math.min(11, currentMonth + 1))}
              disabled={currentMonth === 11}
              className="p-2 hover:bg-muted rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Stat Cards */}
          <div className="grid grid-cols-2 gap-6">
            <StatCard
              label="Encaissé"
              value="305 000 DA"
              trend="+12%"
              trendUp={true}
              details="Mois en cours"
            />
            <StatCard
              label="Généré"
              value="380 000 DA"
              trend="+8%"
              trendUp={true}
              details="Factures émises"
            />
          </div>

          {/* Trend Chart */}
          <div className="bg-card rounded-lg border border-border p-6">
            <h3 className="text-base font-semibold text-foreground mb-4">Évolution 6 mois</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="month" stroke="var(--color-muted-foreground)" />
                <YAxis stroke="var(--color-muted-foreground)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-card)',
                    border: `1px solid var(--color-border)`,
                    borderRadius: '0.5rem',
                  }}
                />
                <Legend wrapperStyle={{ color: 'var(--color-foreground)' }} />
                <Line type="monotone" dataKey="collected" stroke="var(--color-chart-1)" strokeWidth={2} dot={false} name="Encaissé" />
                <Line type="monotone" dataKey="earned" stroke="var(--color-chart-3)" strokeWidth={2} dot={false} name="Généré" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Revenue by Subject Chart */}
          <div className="bg-card rounded-lg border border-border p-6">
            <h3 className="text-base font-semibold text-foreground mb-4">Chiffre d&apos;affaires par matière</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={subjectRevenue}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 150, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis type="number" stroke="var(--color-muted-foreground)" />
                <YAxis dataKey="subject" type="category" stroke="var(--color-muted-foreground)" width={140} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-card)',
                    border: `1px solid var(--color-border)`,
                    borderRadius: '0.5rem',
                  }}
                />
                <Bar dataKey="revenue" fill="var(--color-primary)" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Teachers Table */}
          <div>
            <h3 className="text-base font-semibold text-foreground mb-4">Salaires des enseignants</h3>
            <div className="bg-card rounded-lg border border-border overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Enseignant</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">Matière</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wide">Étudiants</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wide">Salaire</th>
                  </tr>
                </thead>
                <tbody>
                  {teacherData.map((teacher) => (
                    <tr key={teacher.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="px-6 py-3 text-sm font-medium text-foreground">{teacher.name}</td>
                      <td className="px-6 py-3 text-sm text-muted-foreground">{teacher.subject}</td>
                      <td className="px-6 py-3 text-sm text-center text-foreground">{teacher.students}</td>
                      <td className="px-6 py-3 text-sm font-semibold text-primary text-right">{teacher.salary.toLocaleString('fr-DZ')} DA</td>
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
