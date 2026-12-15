// Windows-app (Tauri): doorschijnend venster.
// Windows vervaagt het bureaublad achter het venster (blur-effect, blijft ook
// aan als het venster niet actief is). De lichte of donkere tint komt uit de CSS,
// zodat tekst altijd leesbaar blijft.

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
      await win.setEffects({ effects: ['blur'], color: [0, 0, 0, 0] })
      await win.setTheme(theme)
    } catch (e) {
      console.warn('Venster-effect niet gezet', e)
    }
  }
  apply()
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', apply)
  new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
}
