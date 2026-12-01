import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { App } from './App'
import { ToastProvider } from './components/ui/Toast'
import { SettingsProvider } from './lib/settings'

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (this.state.error) {
      return (
        <div className="grid h-full place-items-center p-8 text-center">
          <div>
            <p className="text-[15px] font-semibold">Une erreur inattendue s'est produite dans l'interface.</p>
            <p className="mt-2 text-xs text-muted">{this.state.error.message}</p>
            <button className="mt-4 rounded-full bg-hover px-4 py-2 text-[13px]" onClick={() => location.reload()}>Recharger</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <ToastProvider>
        <SettingsProvider>
          <App />
        </SettingsProvider>
      </ToastProvider>
    </ErrorBoundary>
  </StrictMode>
)
