import { useCallback, useEffect, useMemo, useState } from 'react'
import { LangContext, fill } from './context.js'
import { en, fr } from './strings.js'

const DICTS = { en, fr }

const savedLang = () => {
  try {
    const s = localStorage.getItem('lang')
    if (s === 'en' || s === 'fr') return s
    return navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en'
  } catch {
    return 'en'
  }
}

export default function LangProvider({ children }) {
  const [lang, setLang] = useState(savedLang)

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem('lang', lang)
    } catch {
      /* ignore */
    }
  }, [lang])

  const t = useCallback((key, vars) => fill(DICTS[lang][key] ?? en[key] ?? key, vars), [lang])
  const value = useMemo(() => ({ lang, setLang, t }), [lang, t])
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}
