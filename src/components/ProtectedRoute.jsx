import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import BottomNav from './BottomNav'

export default function ProtectedRoute() {
  const { session, loading } = useAuth()

  if (loading) return <div className="center-screen"><div className="spinner" /></div>
  if (!session) return <Navigate to="/login" replace />

  return (
    <div className="app-shell">
      <main className="app-content">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
