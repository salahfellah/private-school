'use client'

import { LogOut, Calendar, Users, BookOpen, DoorOpen, Clock, CheckCircle, DollarSign, Settings } from 'lucide-react'

type Screen = 'tableau-du-jour' | 'profil-eleve' | 'finance' | 'presence' | 'eleves' | 'matieres' | 'emploi-du-temps' | 'enseignants-salles' | 'parametres'

interface SidebarProps {
  currentScreen: Screen
  onScreenChange: (screen: Screen) => void
}

const navItems = [
  { id: 'tableau-du-jour', label: 'Tableau du jour', icon: Calendar },
  { id: 'eleves', label: 'Élèves', icon: Users },
  { id: 'finance', label: 'Finance', icon: DollarSign },
  { id: 'presence', label: 'Présence', icon: CheckCircle },
  { id: 'matieres', label: 'Matières', icon: BookOpen },
  { id: 'emploi-du-temps', label: 'Emploi du temps', icon: Clock },
  { id: 'enseignants-salles', label: 'Enseignants & Salles', icon: DoorOpen },
  { id: 'parametres', label: 'Paramètres', icon: Settings },
]

export default function Sidebar({ currentScreen, onScreenChange }: SidebarProps) {
  return (
    <aside className="w-56 bg-sidebar border-r border-sidebar-border flex flex-col h-screen">
      {/* Header */}
      <div className="px-6 py-6 border-b border-sidebar-border">
        <div className="space-y-1">
          <h1 className="text-lg font-semibold text-sidebar-foreground">Lycée Al-Farabi</h1>
          <p className="text-xs text-muted-foreground">Système de Gestion</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = currentScreen === item.id

          return (
            <button
              key={item.id}
              onClick={() => onScreenChange(item.id as Screen)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="text-left">{item.label}</span>
            </button>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 border-t border-sidebar-border">
        <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors">
          <LogOut className="w-4 h-4 flex-shrink-0" />
          <span>Déconnexion</span>
        </button>
      </div>
    </aside>
  )
}
