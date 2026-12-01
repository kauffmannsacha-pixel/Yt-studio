import { HashRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { DashboardPage } from './pages/Dashboard'
import { AnalysisPage, ArchivesPage, ChannelsPage, PublicationPage, ScriptsPage, StudioPage } from './pages/modules'
import { SettingsPage } from './pages/settings/SettingsPage'
import { useSettings } from './lib/settings'
import { ErrorState } from './components/ui/EmptyState'
import { Logo } from './components/layout/Logo'

export function App() {
  const { settings, error } = useSettings()
  if (error) return <div className="grid h-full place-items-center"><ErrorState message={`Impossible de charger les paramètres : ${error}`} onRetry={() => location.reload()} /></div>
  if (!settings) return <div className="grid h-full place-items-center"><Logo size={48} /></div>
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="channels/*" element={<ChannelsPage />} />
          <Route path="scripts/*" element={<ScriptsPage />} />
          <Route path="analysis/*" element={<AnalysisPage />} />
          <Route path="studio/*" element={<StudioPage />} />
          <Route path="publication/*" element={<PublicationPage />} />
          <Route path="archives/*" element={<ArchivesPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="settings/:tab" element={<SettingsPage />} />
          <Route path="*" element={<DashboardPage />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
