import { useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import BottomNav from './BottomNav'
import ActiveWorkoutBar from './ActiveWorkoutBar'

export default function ProtectedRoute({ nav = true }) {
  const { session, loading } = useAuth()
  const [hasActive, setHasActive] = useState(false)

  if (loading) return <div className="center-screen"><div className="spinner" /></div>
  if (!session) return <Navigate to="/login" replace />

  return (
    <div className="app-shell">
      <main className={'app-content' + (nav ? (hasActive ? ' with-mini' : '') : ' no-nav')}>
        <Outlet />
      </main>
      {nav && <ActiveWorkoutBar onChange={setHasActive} />}
      {nav && <BottomNav />}
    </div>
  )
}
