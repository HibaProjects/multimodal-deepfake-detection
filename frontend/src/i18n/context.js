import { createContext, useContext } from 'react'
import { en } from './strings.js'

export const fill = (text, vars) => (vars ? text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? '')) : text)
export const LangContext = createContext({ lang: 'en', setLang: () => {}, t: (k, v) => fill(en[k] ?? k, v) })
export const useT = () => useContext(LangContext)
