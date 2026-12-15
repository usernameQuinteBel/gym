// Thema: 'system' volgt het toestel, 'light' en 'dark' forceren.
const KEY = 'theme'

export function getThemePreference() {
  try {
    const t = localStorage.getItem(KEY)
    return t === 'light' || t === 'dark' ? t : 'system'
  } catch {
    return 'system'
  }
}

export function setThemePreference(pref) {
  const root = document.documentElement
  try {
    if (pref === 'system') {
      localStorage.removeItem(KEY)
      delete root.dataset.theme
    } else {
      localStorage.setItem(KEY, pref)
      root.dataset.theme = pref
    }
  } catch {
    if (pref === 'system') delete root.dataset.theme
    else root.dataset.theme = pref
  }
}
