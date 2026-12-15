import { useEffect } from 'react'
import { createPortal } from 'react-dom'

// Open sheets, de bovenste laatst: Escape sluit alleen die
const stack = []

// iOS-sheet: schuift van onder in, met grijper, titel en knoppen links/rechts
export default function Sheet({ open, title, onClose, left, right, compact = false, children }) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const token = {}
    stack.push(token)
    const onKey = (e) => e.key === 'Escape' && stack[stack.length - 1] === token && onClose?.()
    window.addEventListener('keydown', onKey)
    return () => {
      stack.splice(stack.indexOf(token), 1)
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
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
    </div>,
    document.body,
  )
}
