import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ar } from './ar'

export type Lang = 'ar' | 'en'

type Vars = Record<string, string | number>

interface I18nContextValue {
  lang: Lang
  dir: 'rtl' | 'ltr'
  /** Translate an English source string to the active language, with {var} interpolation. */
  t: (key: string, vars?: Vars) => string
  setLang: (l: Lang) => void
  toggle: () => void
}

const I18nContext = createContext<I18nContextValue | null>(null)
const STORAGE_KEY = 'pulse.lang'

function interpolate(text: string, vars?: Vars) {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : `{${k}}`))
}

function getInitialLang(): Lang {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored === 'en' || stored === 'ar' ? stored : 'ar'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(getInitialLang)
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  useEffect(() => {
    const root = document.documentElement
    root.lang = lang
    root.dir = dir
    localStorage.setItem(STORAGE_KEY, lang)
  }, [lang, dir])

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      dir,
      t: (key, vars) => interpolate(lang === 'ar' ? ar[key] ?? key : key, vars),
      setLang: setLangState,
      toggle: () => setLangState((l) => (l === 'ar' ? 'en' : 'ar')),
    }),
    [lang, dir],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
