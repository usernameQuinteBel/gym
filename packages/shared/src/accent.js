// Accentkleur die je zelf kiest. Verdeling 60/30/10:
// 60% neutraal glas en grijs, 30% inkt (tekst en lijnen), 10% accent
// (hoofdknoppen, gekozen items, grafiekhoogtepunt en getrainde spieren).
const KEY = 'accent'

export const ACCENTS = [
  { id: 'grafiet', name: 'Grafiet', color: null },
  { id: 'blauw', name: 'Blauw', color: '#2F6FED' },
  { id: 'turkoois', name: 'Turkoois', color: '#0E9F9A' },
  { id: 'groen', name: 'Groen', color: '#1F9D55' },
  { id: 'geel', name: 'Geel', color: '#E3A008', ink: '#1C1C20' },
  { id: 'oranje', name: 'Oranje', color: '#EF6C1A' },
  { id: 'rood', name: 'Rood', color: '#E5484D' },
  { id: 'roze', name: 'Roze', color: '#D6409F' },
  { id: 'paars', name: 'Paars', color: '#7C5CFF' },
]

const VARS = ['--accent', '--on-accent', '--tint', '--on-tint', '--brand', '--lvl-1', '--lvl-2', '--lvl-3', '--lvl-4', '--lvl-5']
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const toHex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
const mix = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t))
const asHex = (css) => {
  const v = css.trim()
  if (/^#[0-9a-f]{6}$/i.test(v)) return v
  const m = v.match(/\d+(\.\d+)?/g)
  return m ? toHex(m.slice(0, 3).map(Number)) : '#C4C4CA'
}

let current = 'grafiet'

export function getAccent() {
  try { return localStorage.getItem(KEY) || 'grafiet' } catch { return 'grafiet' }
}

// Zet de kleurvariabelen; opnieuw aanroepen na een themawissel (licht/donker)
// Tekstkleur op de accentkleur: zwart op lichte kleuren, wit op donkere
export function inkFor(color) {
  const [r, g, b] = hex(color).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#1C1C20' : '#FFFFFF'
}

// Geeft de echte kleur (#rrggbb) of null voor standaard grafiet
export function accentColor(id = current) {
  if (/^#[0-9a-f]{6}$/i.test(id ?? '')) return id
  return ACCENTS.find((x) => x.id === id)?.color ?? null
}

// id is een #rrggbb-kleur uit de kleurkiezer, of een oude naam (blauw, …)
export function applyAccent(id = current) {
  const isHex = /^#[0-9a-f]{6}$/i.test(id ?? '')
  const a = isHex ? { id: id.toLowerCase(), color: id.toLowerCase() } : (ACCENTS.find((x) => x.id === id) ?? ACCENTS[0])
  current = a.id
  try { localStorage.setItem(KEY, a.id) } catch { /* geen opslag */ }
  const root = document.documentElement
  VARS.forEach((v) => root.style.removeProperty(v))
  if (a.color) {
    const ink = a.ink ?? inkFor(a.color)
    root.style.setProperty('--accent', a.color)
    root.style.setProperty('--on-accent', ink)
    root.style.setProperty('--tint', a.color)
    root.style.setProperty('--on-tint', ink)
    root.style.setProperty('--brand', a.color)
    // Niveaus van getrainde spieren: van neutraal grijs naar de accentkleur
    const base = asHex(getComputedStyle(root).getPropertyValue('--lvl-0') || '#C4C4CA')
    ;[0.28, 0.46, 0.64, 0.82, 1].forEach((t, i) => root.style.setProperty(`--lvl-${i + 1}`, mix(base, a.color, t)))
  }
  window.dispatchEvent(new Event('accentchange'))
}

// Bij het opstarten: laatst gekozen kleur, en opnieuw bij elke themawissel
export function initAccent() {
  applyAccent(getAccent())
  const re = () => applyAccent(current)
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', re)
  new MutationObserver(re).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
}
