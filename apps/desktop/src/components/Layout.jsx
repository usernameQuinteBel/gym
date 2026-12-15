import { NavLink, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { BodyIcon, ChatIcon, PhotoIcon, DumbbellIcon, GrowthIcon, HistoryIcon, OverviewIcon, SchemaIcon, SettingsIcon } from './Icons'

const NAV = [
  { to: '/', label: 'Home', Icon: OverviewIcon, end: true },
  { to: '/spieren', label: 'Spieren', Icon: BodyIcon },
  { to: '/oefeningen', label: 'Oefeningen', Icon: DumbbellIcon },
  { to: '/groei', label: 'Groei', Icon: GrowthIcon },
  { to: '/schema', label: 'Schema', Icon: SchemaIcon },
  { to: '/workouts', label: 'Workouts', Icon: HistoryIcon },
  { to: '/fotos', label: "Foto's", Icon: PhotoIcon },
  { to: '/coach', label: 'Coach', Icon: ChatIcon },
]

export default function Layout() {
  const { session, profile, loading } = useAuth()
  if (loading) return <div className="loading"><div className="spinner" /></div>
  if (!session) return <Navigate to="/login" replace />

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><img src="/icon.svg" alt="" /> Gym</div>
        <nav className="nav" aria-label="Hoofdmenu">
          {NAV.map(({ to, label, Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
              <Icon /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot nav">
          <NavLink to="/instellingen" className={({ isActive }) => (isActive ? 'active' : '')}><SettingsIcon /> Instellingen</NavLink>
          <div className="user-line">
            <span className="avatar">{profile?.username?.[0]?.toUpperCase()}</span>
            <span className="muted">{profile?.username}</span>
          </div>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  )
}
