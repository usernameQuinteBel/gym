import { useEffect, useState } from 'react'
import { Logo } from './Icons'
import { t } from '@gym/shared/i18n'

const isNative = () => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

// Eigen titelbalk voor de Windows-app (zonder Windows-rand): logo, naam en vensterknoppen.
// De hele balk sleept het venster; dubbelklikken maximaliseert.
export default function TitleBar() {
  const [win, setWin] = useState(null)
  const [max, setMax] = useState(false)

  useEffect(() => {
    if (!isNative()) return
    let off
    import('@tauri-apps/api/window').then(async ({ getCurrentWindow }) => {
      const w = getCurrentWindow()
      setWin(w)
      setMax(await w.isMaximized().catch(() => false))
      off = await w.onResized(async () => setMax(await w.isMaximized().catch(() => false)))
    })
    return () => off?.()
  }, [])

  if (!isNative()) return null
  // Zelf slepen starten: werkt ook als data-tauri-drag-region door iets anders niet doorkomt
  const drag = (e) => {
    if (e.button !== 0 || e.target.closest('button')) return
    if (e.detail === 2) win?.toggleMaximize()
    else win?.startDragging()
  }
  return (
    <header className="titlebar" onMouseDown={drag}>
      <span className="titlebar-brand"><Logo size={16} /> Gym</span>
      <div className="titlebar-buttons">
        <button type="button" aria-label={t('Minimaliseren')} onClick={() => win?.minimize()}>
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M0 5h10" stroke="currentColor" /></svg>
        </button>
        <button type="button" aria-label={max ? t('Verkleinen') : t('Maximaliseren')} onClick={() => win?.toggleMaximize()}>
          {max
            ? <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 0.5h7v7M0.5 2.5h7v7h-7z" fill="none" stroke="currentColor" /></svg>
            : <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor" /></svg>}
        </button>
        <button type="button" className="close" aria-label={t('Sluiten')} onClick={() => win?.close()}>
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M0 0l10 10M10 0L0 10" stroke="currentColor" /></svg>
        </button>
      </div>
    </header>
  )
}
