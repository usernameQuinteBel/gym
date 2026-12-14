import { useEffect } from 'react'
import { CloseIcon } from './Icons'

// Paneel dat van onderen inschuift (mobiel) of gecentreerd staat (desktop)
export default function Sheet({ open, title, onClose, children }) {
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
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Sluiten"><CloseIcon /></button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}
