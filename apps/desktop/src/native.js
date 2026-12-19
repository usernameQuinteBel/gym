// Windows-app (Tauri). Standaard een gewoon venster met de grijze achtergrond van de app.
// Met "Doorschijnend venster" in Instellingen vervaagt Windows het bureaublad erachter.

const KEY = 'glassWindow'

// Doorschijnend (vervaagd) venster bestaat alleen op Windows
export const isLinux = /Linux/i.test(navigator.userAgent) && !/Android/i.test(navigator.userAgent)

export function getGlassWindow() {
  if (isLinux) return false
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}

function currentTheme() {
  const forced = document.documentElement.dataset.theme
  if (forced === 'light' || forced === 'dark') return forced
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

let applyNow = null

export async function setGlassWindow(on) {
  try { localStorage.setItem(KEY, on ? '1' : '0') } catch { /* geen opslag */ }
  await applyNow?.(true)
}

export async function setupNativeWindow() {
  if (!('__TAURI_INTERNALS__' in window)) return
  const root = document.documentElement
  root.classList.add('native')
  if (isLinux) root.classList.add('native-linux')
  const { getCurrentWindow } = await import('@tauri-apps/api/window')
  const win = getCurrentWindow()
  let last = null
  applyNow = async (force = false) => {
    const theme = currentTheme()
    const glass = getGlassWindow()
    const key = `${theme}|${glass}`
    if (key === last && !force) return
    last = key
    root.classList.toggle('native-glass', glass)
    try {
      if (!isLinux) {
        if (glass) await win.setEffects({ effects: ['blur'], color: [0, 0, 0, 0] })
        else await win.clearEffects()
      }
      await win.setTheme(theme)
    } catch (e) {
      console.warn('Venster-effect niet gezet', e)
    }
  }
  applyNow()
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyNow())
  new MutationObserver(() => applyNow()).observe(root, { attributes: true, attributeFilter: ['data-theme'] })
}
