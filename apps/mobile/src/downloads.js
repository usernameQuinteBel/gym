import { useEffect, useState } from 'react'
import { L, locale } from '@gym/shared/i18n'

// Vaste links naar de nieuwste build (gemaakt door GitHub Actions)
const BASE = 'https://github.com/usernameQuinteBel/gym/releases/latest/download/'
export const WINDOWS_DOWNLOAD = BASE + 'Gym-Windows-setup.exe'
export const LINUX_APPIMAGE = BASE + 'Gym-Linux.AppImage'
export const LINUX_DEB = BASE + 'Gym-Linux.deb'
export const LINUX_RPM = BASE + 'Gym-Linux.rpm'

// Welk systeem de bezoeker gebruikt; Linux krijgt de AppImage, de rest Windows
export const isLinuxVisitor = () => typeof navigator !== 'undefined' && /Linux|X11/i.test(navigator.userAgent) && !/Android/i.test(navigator.userAgent)

// Versie, grootte en datum van de nieuwste release, één keer per bezoek opgehaald
export function useRelease() {
  const [rel, setRel] = useState(() => { try { return JSON.parse(sessionStorage.getItem('gym-release-2')) } catch { return null } })
  useEffect(() => {
    if (rel) return
    fetch('https://api.github.com/repos/usernameQuinteBel/gym/releases/latest')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j) return
        const size = (end) => j.assets?.find((a) => a.name.endsWith(end))?.size ?? null
        const v = { version: (j.tag_name || '').replace(/^desktop-v/, ''), size: size('.exe'), linux: size('.AppImage'), deb: size('.deb'), date: j.published_at }
        setRel(v)
        try { sessionStorage.setItem('gym-release-2', JSON.stringify(v)) } catch { /* privémodus */ }
      })
      .catch(() => {})
  }, [rel])
  return rel
}

export function releaseLine(rel) {
  const linux = isLinuxVisitor()
  const parts = [linux ? L('Linux: AppImage, .deb of .rpm', 'Linux: AppImage, .deb or .rpm') : L('Windows 10 en 11', 'Windows 10 and 11'), L('gratis', 'free')]
  const bytes = linux ? rel?.linux : rel?.size
  if (bytes) parts.push(`${(bytes / 1048576).toLocaleString(locale(), { maximumFractionDigits: 1 })} MB`)
  if (rel?.version) parts.push(`${L('versie', 'version')} ${rel.version}`)
  if (rel?.date) parts.push(`${L('bijgewerkt op', 'updated')} ${new Date(rel.date).toLocaleDateString(locale(), { day: 'numeric', month: 'long' })}`)
  return parts.join(' · ')
}

// Titel van het tabblad per pagina
export function useTitle(t) {
  useEffect(() => { document.title = t ? `${t} · Gym` : L('Gym, de app voor je pc', 'Gym, the app for your PC') }, [t])
}
