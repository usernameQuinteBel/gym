import { useEffect, useState } from 'react'
import { t } from '@gym/shared/i18n'

// Ingebouwde updater van de pc-app: kijkt bij het openen (en elk uur) of er een nieuwe build is.
// Op de site, of in een build zonder updatersleutel, doet dit niets.
const native = () => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
const HOUR = 60 * 60 * 1000

export default function Updater() {
  const [update, setUpdate] = useState(null)
  const [state, setState] = useState('idle') // idle | busy | error
  const [pct, setPct] = useState(0)

  useEffect(() => {
    if (!native()) return
    let stop = false
    const look = async () => {
      try {
        const { check } = await import('@tauri-apps/plugin-updater')
        const u = await check()
        if (!stop && u) setUpdate(u)
      } catch { /* geen updater in deze build of geen internet */ }
    }
    look()
    const id = setInterval(look, HOUR)
    return () => { stop = true; clearInterval(id) }
  }, [])

  if (!update) return null

  const install = async () => {
    setState('busy'); setPct(0)
    try {
      let total = 0, got = 0
      await update.downloadAndInstall((e) => {
        if (e.event === 'Started') total = e.data.contentLength ?? 0
        if (e.event === 'Progress') { got += e.data.chunkLength; if (total) setPct(Math.round((got / total) * 100)) }
      })
      const { relaunch } = await import('@tauri-apps/plugin-process')
      await relaunch()
    } catch {
      setState('error')
    }
  }

  return (
    <div className="updater">
      <span>
        <strong>{t('Nieuwe versie')}</strong>
        <small>{state === 'busy' ? (pct ? `${t('Downloaden')} ${pct}%` : t('Downloaden')) : state === 'error' ? t('Bijwerken mislukt') : update.version}</small>
      </span>
      <button type="button" className="btn btn-primary btn-sm" disabled={state === 'busy'} onClick={install}>
        {state === 'error' ? t('Opnieuw') : t('Bijwerken')}
      </button>
    </div>
  )
}
