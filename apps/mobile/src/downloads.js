import { useEffect, useState } from 'react'

// Vaste link naar de nieuwste Windows-installer (gebouwd door GitHub Actions)
export const WINDOWS_DOWNLOAD = 'https://github.com/usernameQuinteBel/gym/releases/latest/download/Gym-Windows-setup.exe'

// Versie, grootte en datum van de nieuwste release, één keer per bezoek opgehaald
export function useRelease() {
  const [rel, setRel] = useState(() => { try { return JSON.parse(sessionStorage.getItem('gym-release')) } catch { return null } })
  useEffect(() => {
    if (rel) return
    fetch('https://api.github.com/repos/usernameQuinteBel/gym/releases/latest')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j) return
        const asset = j.assets?.find((a) => a.name.endsWith('.exe'))
        const v = { version: (j.tag_name || '').replace(/^desktop-v/, ''), size: asset?.size ?? null, date: j.published_at }
        setRel(v)
        try { sessionStorage.setItem('gym-release', JSON.stringify(v)) } catch { /* privémodus */ }
      })
      .catch(() => {})
  }, [rel])
  return rel
}

export function releaseLine(rel) {
  const parts = ['Windows 10 en 11', 'gratis']
  if (rel?.size) parts.push(`${(rel.size / 1048576).toLocaleString('nl-BE', { maximumFractionDigits: 1 })} MB`)
  if (rel?.version) parts.push(`versie ${rel.version}`)
  if (rel?.date) parts.push(`bijgewerkt op ${new Date(rel.date).toLocaleDateString('nl-BE', { day: 'numeric', month: 'long' })}`)
  return parts.join(' · ')
}

// Titel van het tabblad per pagina
export function useTitle(t) {
  useEffect(() => { document.title = t ? `${t} · Gym` : 'Gym, de app voor je pc' }, [t])
}
