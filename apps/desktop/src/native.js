// Windows-app (Tauri): doorschijnend venster met Acrylic.
// De tint van Windows volgt licht/donker en houdt weinig dekking,
// zodat het bureaublad echt doorschijnt.
const TINT = {
  light: [243, 243, 245, 80],
  dark: [10, 10, 12, 110],
}

function currentTheme() {
  const forced = document.documentElement.dataset.theme
  if (forced === 'light' || forced === 'dark') return forced
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export async function setupNativeWindow() {
  if (!('__TAURI_INTERNALS__' in window)) return
  document.documentElement.classList.add('native')
  const { getCurrentWindow } = await import('@tauri-apps/api/window')
  const win = getCurrentWindow()
  let last = null
  const apply = async () => {
    const theme = currentTheme()
    if (theme === last) return
    last = theme
    try {
      await win.setEffects({ effects: ['acrylic'], color: TINT[theme] })
      await win.setTheme(theme)
    } catch (e) {
      console.warn('Venster-effect niet gezet', e)
    }
  }
  apply()
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', apply)
  new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
}
