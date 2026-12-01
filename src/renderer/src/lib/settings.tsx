import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { AppSettings, SettingKey } from '@shared/types'
import { api } from './api'
import { useToast } from '@/components/ui/Toast'

interface Ctx {
  settings: AppSettings | null
  error: string | null
  update: <K extends SettingKey>(key: K, value: AppSettings[K]) => Promise<void>
  replace: (s: AppSettings) => void
  resolvedTheme: 'dark' | 'light'
}

const SettingsContext = createContext<Ctx | null>(null)

function systemDark(): boolean {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sysDark, setSysDark] = useState(systemDark())
  const toast = useToast()

  useEffect(() => {
    api('settings:getAll').then(setSettings).catch((e: Error) => setError(e.message))
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    const on = (): void => setSysDark(mq.matches)
    mq?.addEventListener('change', on)
    return () => mq?.removeEventListener('change', on)
  }, [])

  const theme = settings?.['ui.theme'] ?? 'dark'
  const resolvedTheme: 'dark' | 'light' = theme === 'system' ? (sysDark ? 'dark' : 'light') : theme

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', resolvedTheme === 'dark')
    void api('window:setTheme', resolvedTheme).catch(() => undefined)
  }, [resolvedTheme])

  useEffect(() => {
    document.documentElement.classList.toggle('density-comfortable', settings?.['ui.density'] === 'comfortable')
    if (settings) document.title = settings['app.name']
  }, [settings])

  const update = useCallback(
    async <K extends SettingKey>(key: K, value: AppSettings[K]) => {
      const prev = settings
      if (prev) setSettings({ ...prev, [key]: value })
      try {
        setSettings(await api('settings:set', key, value))
      } catch (e) {
        setSettings(prev)
        toast.error((e as Error).message)
      }
    },
    [settings, toast]
  )

  return (
    <SettingsContext.Provider value={{ settings, error, update, replace: setSettings, resolvedTheme }}>{children}</SettingsContext.Provider>
  )
}

export function useSettings(): Ctx {
  const c = useContext(SettingsContext)
  if (!c) throw new Error('useSettings hors SettingsProvider')
  return c
}
