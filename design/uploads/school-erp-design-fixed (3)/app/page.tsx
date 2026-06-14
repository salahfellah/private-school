'use client'

import { useState } from 'react'
import Sidebar from '@/components/sidebar'
import TableauDuJour from '@/components/screens/tableau-du-jour'
import ProfilEleve from '@/components/screens/profil-eleve'
import Finance from '@/components/screens/finance'
import Presence from '@/components/screens/presence'
import Eleves from '@/components/screens/eleves'
import Matieres from '@/components/screens/matieres'
import EmploiDuTemps from '@/components/screens/emploi-du-temps'
import EnseignantsSalles from '@/components/screens/enseignants-salles'
import Parametres from '@/components/screens/parametres'

type Screen = 'tableau-du-jour' | 'profil-eleve' | 'finance' | 'presence' | 'eleves' | 'matieres' | 'emploi-du-temps' | 'enseignants-salles' | 'parametres'

export default function Home() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('tableau-du-jour')

  return (
    <div className="flex h-screen bg-background">
      <Sidebar currentScreen={currentScreen} onScreenChange={setCurrentScreen} />
      <main className="flex-1 flex flex-col overflow-hidden">
        {currentScreen === 'tableau-du-jour' && <TableauDuJour />}
        {currentScreen === 'profil-eleve' && <ProfilEleve />}
        {currentScreen === 'finance' && <Finance />}
        {currentScreen === 'presence' && <Presence />}
        {currentScreen === 'eleves' && <Eleves />}
        {currentScreen === 'matieres' && <Matieres />}
        {currentScreen === 'emploi-du-temps' && <EmploiDuTemps />}
        {currentScreen === 'enseignants-salles' && <EnseignantsSalles />}
        {currentScreen === 'parametres' && <Parametres />}
      </main>
    </div>
  )
}
