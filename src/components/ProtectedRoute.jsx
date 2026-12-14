import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import BottomNav from './BottomNav'

export default function ProtectedRoute({ nav = true }) {
  const { session, loading } = useAuth()

  if (loading) return <div className="center-screen"><div className="spinner" /></div>
  if (!session) return <Navigate to="/login" replace />

  return (
    <div className="app-shell">
      <main className={'app-content' + (nav ? '' : ' no-nav')}>
        <Outlet />
      </main>
      {nav && <BottomNav />}
    </div>
  )
}
