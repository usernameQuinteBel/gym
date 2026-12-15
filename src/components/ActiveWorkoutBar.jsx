import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { formatDuration, getActiveSession } from '../lib/api'
import useNow from '../lib/useNow'
import { ChevronRightIcon } from './Icons'

// Zolang er een workout loopt: een balk boven de tabbalk om terug te keren
export default function ActiveWorkoutBar({ onChange }) {
  const { user } = useAuth()
  const location = useLocation()
  const now = useNow(1000)
  const [active, setActive] = useState(null)

  useEffect(() => {
    let alive = true
    getActiveSession(user.id).then((a) => { if (alive) { setActive(a); onChange?.(Boolean(a)) } }).catch(() => {})
    return () => { alive = false }
  }, [user.id, location.pathname, onChange])

  if (!active) return null

  return (
    <Link to={`/session/${active.id}`} className="mini-bar" aria-label={`Workout ${active.name} loopt, ga verder`}>
      <span className="mini-dot" aria-hidden="true" />
      <span className="mini-main">
        <strong>{active.name}</strong>
        <span>Bezig · {formatDuration(now - new Date(active.started_at).getTime())}</span>
      </span>
      <ChevronRightIcon />
    </Link>
  )
}
