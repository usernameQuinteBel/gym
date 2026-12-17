// Twee talen: Nederlands (de bron) en Engels.
// t('Nederlandse tekst') geeft de Engelse vertaling als die bestaat en Engels gekozen is.
// Variabelen: t('Gemiddeld {n} per week', { n: 12 }).
// Bij een taalwissel herlaadt de app zichzelf via een key op de wortel (zie useLang).
import { useSyncExternalStore } from 'react'
import BASE from './en.js'

const KEY = 'gym-lang'
const EN = { ...BASE }
const subs = new Set()
const localizers = []

function initial() {
  try { const s = localStorage.getItem(KEY); if (s === 'nl' || s === 'en') return s } catch { /* geen opslag */ }
  const n = (typeof navigator !== 'undefined' && navigator.language) || 'nl'
  return /^nl\b/i.test(n) ? 'nl' : 'en'
}
let lang = initial()

export const getLang = () => lang
export const locale = () => (lang === 'en' ? 'en-GB' : 'nl-BE')

export function addEnglish(dict) { Object.assign(EN, dict); localizers.forEach((f) => f()) }
export function onLocalize(fn) { localizers.push(fn); fn() }

export function t(s, vars) {
  let r = lang === 'en' ? (EN[s] ?? s) : s
  if (vars) r = r.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''))
  return r
}

export function setLang(l) {
  if (l === lang || (l !== 'nl' && l !== 'en')) return
  lang = l
  try { localStorage.setItem(KEY, l) } catch { /* geen opslag */ }
  if (typeof document !== 'undefined') document.documentElement.lang = l
  localizers.forEach((f) => f())
  subs.forEach((f) => f())
}

export function useLang() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => lang, () => lang)
}

if (typeof document !== 'undefined') document.documentElement.lang = lang

// Twee versies naast elkaar, voor langere teksten met opmaak
export const L = (nl, en) => (lang === 'en' ? en : nl)

// Datum- en getalnotatie in de gekozen taal (ook voor constanten die bij het laden gemaakt worden)
export const dateFormat = (opts) => ({ format: (d) => new Intl.DateTimeFormat(locale(), opts).format(d) })
