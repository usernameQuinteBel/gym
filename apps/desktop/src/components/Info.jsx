import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { t } from '@gym/shared/i18n'

// Info-icoon. De uitleg staat in een portal op document.body, zodat geen kaart
// met overflow hem afknipt, en schuift binnen het venster als er weinig plaats is.
export default function Info({ children, label }) {
  label = label ?? t('Uitleg')
  const btn = useRef(null)
  const tip = useRef(null)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(null)

  useLayoutEffect(() => {
    if (!open || !btn.current || !tip.current) return
    const place = () => {
      const b = btn.current.getBoundingClientRect()
      const t = tip.current.getBoundingClientRect()
      const m = 8
      let left = b.left + b.width / 2 - t.width / 2
      left = Math.max(m, Math.min(left, window.innerWidth - t.width - m))
      let top = b.bottom + 6
      if (top + t.height > window.innerHeight - m) top = Math.max(m, b.top - t.height - 6)
      setPos({ left, top })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true) }
  }, [open])

  const show = () => { setPos(null); setOpen(true) }
  const hide = () => setOpen(false)

  return (
    <span className="info">
      <button ref={btn} type="button" className="info-btn" aria-label={label}
        onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}
        onClick={(e) => { e.stopPropagation(); open ? hide() : show() }}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8 7.2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="8" cy="4.9" r="0.95" fill="currentColor" />
        </svg>
      </button>
      {open && createPortal(
        <span ref={tip} className={'info-tip' + (pos ? ' on' : '')} role="tooltip"
          style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0 }}>{children}</span>,
        document.body,
      )}
    </span>
  )
}
