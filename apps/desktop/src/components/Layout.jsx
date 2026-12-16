import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { applyAccent } from '@gym/shared/accent'
import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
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

// Positie van een link binnen de zijbalk, voor de glijdende markeringen
const box = (el, root) => {
  if (!el || !root) return null
  const a = el.getBoundingClientRect()
  const b = root.getBoundingClientRect()
  return { top: a.top - b.top, left: a.left - b.left, width: a.width, height: a.height }
}

export default function Layout() {
  const { session, profile, loading } = useAuth()
  const location = useLocation()
  const sideRef = useRef(null)
  const [active, setActive] = useState(null)
  const [hover, setHover] = useState(null)

  // Accentkleur uit je profiel (zelfde op de site en in de app)
  useEffect(() => { if (profile?.accent_color) applyAccent(profile.accent_color) }, [profile?.accent_color])

  // Actieve markering schuift naar de link van de huidige pagina
  useLayoutEffect(() => {
    const root = sideRef.current
    setActive(box(root?.querySelector('.nav a.active'), root))
  }, [location.pathname, loading, session])

  useLayoutEffect(() => {
    const onResize = () => setActive(box(sideRef.current?.querySelector('.nav a.active'), sideRef.current))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  if (loading) return <div className="loading"><div className="spinner" /></div>
  if (!session) return <Navigate to="/login" replace />

  const onOver = (e) => {
    const a = e.target.closest('.nav a')
    if (a) setHover({ ...box(a, sideRef.current), on: true })
  }
  const link = ({ isActive }) => (isActive ? 'active' : '')
  // Bovenste deel van het pad bepaalt de pagina; subpagina's (bv. /spieren/x) animeren niet opnieuw
  const pageKey = '/' + (location.pathname.split('/')[1] ?? '')

  return (
    <div className="shell">
      <aside className="sidebar" ref={sideRef} onMouseOver={onOver} onMouseLeave={() => setHover((h) => h && { ...h, on: false })}>
        {hover && <span className={'nav-hover' + (hover.on ? ' on' : '')} style={{ transform: `translateY(${hover.top}px)`, height: hover.height, left: hover.left, width: hover.width }} aria-hidden="true" />}
        {active && <span className="nav-pill" style={{ transform: `translateY(${active.top}px)`, height: active.height, left: active.left, width: active.width }} aria-hidden="true" />}
        <div className="brand">Gym</div>
        <nav className="nav" aria-label="Hoofdmenu">
          {NAV.map(({ to, label, Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={link}><Icon /> {label}</NavLink>
          ))}
        </nav>
        <div className="sidebar-foot nav">
          <NavLink to="/instellingen" className={link}><SettingsIcon /> Instellingen</NavLink>
          <div className="user-line">
            <span className="avatar">{profile?.username?.[0]?.toUpperCase()}</span>
            <span className="muted">{profile?.username}</span>
          </div>
        </div>
      </aside>
      <main className="main">
        <div className="page-enter" key={pageKey}><Outlet /></div>
      </main>
    </div>
  )
}
