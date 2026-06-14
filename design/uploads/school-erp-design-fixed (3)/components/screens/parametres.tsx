'use client'

import { useState } from 'react'
import PageHeader from '@/components/page-header'
import { Save } from 'lucide-react'
import Accordion from '@/components/accordion'
import FormField from '@/components/form-field'

export default function Parametres() {
  const [schoolName, setSchoolName] = useState('Lycée Al-Farabi')
  const [academicYear, setAcademicYear] = useState('2024-2025')
  const [schoolPhone, setSchoolPhone] = useState('0561234567')
  const [schoolEmail, setSchoolEmail] = useState('info@lycee-alfarabi.dz')
  const [schoolAddress, setSchoolAddress] = useState('123 Rue Principale, Alger, DZ')

  const [currency, setCurrency] = useState('DZD')
  const [dateFormat, setDateFormat] = useState('dd/mm/yyyy')
  const [language, setLanguage] = useState('fr')

  const [enableNotifications, setEnableNotifications] = useState(true)
  const [enablePaymentReminders, setEnablePaymentReminders] = useState(true)
  const [enableAttendanceAlerts, setEnableAttendanceAlerts] = useState(true)

  const accordionItems = [
    {
      id: 'general',
      title: 'Informations générales de l&apos;école',
      content: (
        <div className="space-y-4">
          <FormField label="Nom de l'école">
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </FormField>
          <FormField label="Année académique">
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="Ex: 2024-2025"
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </FormField>
          <FormField label="Téléphone">
            <input
              type="tel"
              value={schoolPhone}
              onChange={(e) => setSchoolPhone(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </FormField>
          <FormField label="Email">
            <input
              type="email"
              value={schoolEmail}
              onChange={(e) => setSchoolEmail(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </FormField>
          <FormField label="Adresse">
            <textarea
              value={schoolAddress}
              onChange={(e) => setSchoolAddress(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </FormField>
        </div>
      ),
    },
    {
      id: 'localization',
      title: 'Localisation et format',
      content: (
        <div className="space-y-4">
          <FormField label="Devise">
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="DZD">Dinar Algérien (DA)</option>
              <option value="USD">Dollar Américain ($)</option>
              <option value="EUR">Euro (€)</option>
            </select>
          </FormField>
          <FormField label="Format de date">
            <select
              value={dateFormat}
              onChange={(e) => setDateFormat(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="dd/mm/yyyy">JJ/MM/YYYY (Française)</option>
              <option value="mm/dd/yyyy">MM/JJ/YYYY (Américaine)</option>
              <option value="yyyy-mm-dd">YYYY-MM-JJ (ISO)</option>
            </select>
          </FormField>
          <FormField label="Langue">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md bg-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="fr">Français</option>
              <option value="ar">Arabe</option>
              <option value="en">English</option>
            </select>
          </FormField>
        </div>
      ),
    },
    {
      id: 'notifications',
      title: 'Notifications et alertes',
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-muted rounded">
            <div>
              <p className="font-medium text-foreground">Notifications générales</p>
              <p className="text-sm text-muted-foreground">Activer les notifications du système</p>
            </div>
            <input
              type="checkbox"
              checked={enableNotifications}
              onChange={(e) => setEnableNotifications(e.target.checked)}
              className="w-5 h-5 cursor-pointer"
            />
          </div>
          <div className="flex items-center justify-between p-3 bg-muted rounded">
            <div>
              <p className="font-medium text-foreground">Rappels de paiement</p>
              <p className="text-sm text-muted-foreground">Envoyer des rappels pour les paiements en attente</p>
            </div>
            <input
              type="checkbox"
              checked={enablePaymentReminders}
              onChange={(e) => setEnablePaymentReminders(e.target.checked)}
              className="w-5 h-5 cursor-pointer"
            />
          </div>
          <div className="flex items-center justify-between p-3 bg-muted rounded">
            <div>
              <p className="font-medium text-foreground">Alertes de présence</p>
              <p className="text-sm text-muted-foreground">Alerter sur les absences importantes</p>
            </div>
            <input
              type="checkbox"
              checked={enableAttendanceAlerts}
              onChange={(e) => setEnableAttendanceAlerts(e.target.checked)}
              className="w-5 h-5 cursor-pointer"
            />
          </div>
        </div>
      ),
    },
    {
      id: 'security',
      title: 'Sécurité et compte',
      content: (
        <div className="space-y-4">
          <div className="space-y-2">
            <h4 className="font-medium text-foreground">Gestion du compte</h4>
            <button className="w-full px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">
              Changer le mot de passe
            </button>
            <button className="w-full px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">
              Authentification à deux facteurs
            </button>
            <button className="w-full px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">
              Sessions actives
            </button>
          </div>
          <div className="border-t border-border pt-4 space-y-2">
            <h4 className="font-medium text-foreground">Données</h4>
            <button className="w-full px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">
              Exporter les données
            </button>
            <button className="w-full px-4 py-2 text-sm font-medium text-status-red border border-status-red rounded hover:bg-status-red/10 transition-colors">
              Supprimer le compte
            </button>
          </div>
        </div>
      ),
    },
    {
      id: 'system',
      title: 'Informations système',
      content: (
        <div className="space-y-3 text-sm">
          <div className="flex justify-between p-3 bg-muted rounded">
            <span className="text-muted-foreground">Version du système:</span>
            <span className="font-medium text-foreground">1.0.0</span>
          </div>
          <div className="flex justify-between p-3 bg-muted rounded">
            <span className="text-muted-foreground">Dernière mise à jour:</span>
            <span className="font-medium text-foreground">15 Jan 2024</span>
          </div>
          <div className="flex justify-between p-3 bg-muted rounded">
            <span className="text-muted-foreground">Base de données:</span>
            <span className="font-medium text-foreground">Optimisée</span>
          </div>
          <div className="flex justify-between p-3 bg-muted rounded">
            <span className="text-muted-foreground">Stockage utilisé:</span>
            <span className="font-medium text-foreground">2.4 GB / 10 GB</span>
          </div>
          <button className="w-full px-4 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors mt-2">
            Vérifier les mises à jour
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="Paramètres"
        subtitle="Configuration du système"
        action={{
          label: 'Enregistrer les modifications',
          onClick: () => {},
        }}
      />

      <div className="flex-1 overflow-y-auto p-6 max-w-4xl">
        <div className="space-y-6">
          {/* Info banner */}
          <div className="bg-primary/10 border border-primary rounded-lg p-4">
            <p className="text-sm text-foreground">
              Toutes les modifications aux paramètres sont automatiquement enregistrées. Contactez le support technique en cas de problème.
            </p>
          </div>

          {/* Accordion sections */}
          <Accordion items={accordionItems} defaultOpen="general" />

          {/* Footer */}
          <div className="border-t border-border pt-6 flex gap-3 justify-end">
            <button className="px-6 py-2 text-sm font-medium text-foreground border border-border rounded hover:bg-muted transition-colors">
              Réinitialiser
            </button>
            <button className="px-6 py-2 text-sm font-medium text-primary-foreground bg-primary rounded hover:opacity-90 transition-opacity flex items-center gap-2">
              <Save size={18} />
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
