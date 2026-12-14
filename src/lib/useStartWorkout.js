import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getActiveSession, getWorkout, startSession } from './api'

// Start een sessie (leeg of vanuit een routine). Loopt er al een, dan ga je daarheen.
export default function useStartWorkout() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function start(workoutId = null) {
    setBusy(true)
    setError('')
    try {
      const active = await getActiveSession(user.id)
      if (active) {
        navigate(`/session/${active.id}`)
        return
      }
      const workout = workoutId ? await getWorkout(workoutId) : null
      const id = await startSession(user.id, workout)
      navigate(`/session/${id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return { start, busy, error }
}
