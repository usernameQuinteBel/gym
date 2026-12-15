import { useEffect } from 'react'

// iOS-sheet: schuift van onder in, met grijper, titel en knoppen links/rechts
export default function Sheet({ open, title, onClose, left, right, compact = false, children }) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className={'sheet' + (compact ? ' compact' : '')} role="dialog" aria-modal="true" aria-label={title}
        onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grabber" />
        <div className="sheet-head">
          <div>{left ?? <button type="button" className="text-btn" onClick={onClose}>Sluit</button>}</div>
          <h2>{title}</h2>
          <div>{right}</div>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}
