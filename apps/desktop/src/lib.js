import { useEffect, useState } from 'react'
import { useAuth } from '@gym/shared/auth'
import { fetchTrainingData } from '@gym/shared/stats'

export const DAY = 24 * 60 * 60 * 1000
export const fmt = (n, d = 0) => Number(n || 0).toLocaleString('nl-BE', { maximumFractionDigits: d })
export const dateFmt = new Intl.DateTimeFormat('nl-BE', { weekday: 'short', day: 'numeric', month: 'short' })

// Laadt alle afgeronde sessies van de laatste `days` dagen
export function useTraining(days) {
  const { user } = useAuth()
  const [state, setState] = useState({ sessions: null, error: '' })
  useEffect(() => {
    let alive = true
    setState({ sessions: null, error: '' })
    fetchTrainingData(user.id, new Date(Date.now() - days * DAY))
      .then((sessions) => alive && setState({ sessions, error: '' }))
      .catch((e) => alive && setState({ sessions: [], error: e.message }))
    return () => { alive = false }
  }, [user.id, days])
  return state
}

export const RANGES = [
  { days: 7, label: '7 dagen' },
  { days: 30, label: '30 dagen' },
  { days: 90, label: '90 dagen' },
]
