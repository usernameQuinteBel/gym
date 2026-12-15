import { useEffect, useRef, useState } from 'react'
import { formatDuration } from '@gym/shared'

// Herinnering om je drank (bv. Yanga) bij te vullen tijdens een workout.
// De laatste keer bijvullen staat per sessie in localStorage.
export default function DrinkBar({ sessionId, startedAt, name, minutes, now }) {
  const key = `drink:${sessionId}`
  const [last, setLast] = useState(() => {
    try { return Number(localStorage.getItem(key)) || new Date(startedAt).getTime() } catch { return new Date(startedAt).getTime() }
  })
  const buzzed = useRef(false)
  const left = last + minutes * 60000 - now
  const due = left <= 0

  useEffect(() => {
    if (due && !buzzed.current) {
      buzzed.current = true
      navigator.vibrate?.([300, 150, 300])
    }
  }, [due])

  function refill() {
    const t = Date.now()
    try { localStorage.setItem(key, String(t)) } catch { /* privémodus */ }
    buzzed.current = false
    setLast(t)
  }

  return (
    <div className={`drink-bar${due ? ' due' : ''}`} role="timer" aria-live="polite">
      <span className="row-main">
        <span className="row-title">{name}</span>
        <span className="row-sub">{due ? 'Bijvullen' : `Bijvullen over ${formatDuration(left)}`}</span>
      </span>
      <button type="button" className={`btn btn-small ${due ? 'btn-primary' : 'btn-secondary'}`} onClick={refill}>Bijgevuld</button>
    </div>
  )
}
