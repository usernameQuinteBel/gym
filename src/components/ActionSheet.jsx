import { useEffect } from 'react'

// iOS-actiemenu: knoppen onderaan, "Annuleer" apart
// actions: [{ label, onClick, destructive, disabled }]
export default function ActionSheet({ open, title, message, actions = [], onCancel, busy = false }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onCancel?.()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div className="action-sheet-backdrop" onClick={onCancel}>
      <div className="action-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="action-group">
          {(title || message) && (
            <div className="action-message">
              {title && <strong>{title}</strong>}
              {message && <p>{message}</p>}
            </div>
          )}
          {actions.map((a) => (
            <button key={a.label} type="button" className={'action-btn' + (a.destructive ? ' destructive' : '')}
              disabled={busy || a.disabled} onClick={a.onClick}>
              {busy && a.primary ? <span className="spinner small" /> : a.label}
            </button>
          ))}
        </div>
        <div className="action-group">
          <button type="button" className="action-btn cancel" onClick={onCancel}>Annuleer</button>
        </div>
      </div>
    </div>
  )
}
