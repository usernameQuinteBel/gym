import { NavLink } from 'react-router-dom'

const items = [
  { to: '/', label: 'Home', icon: HomeIcon, end: true },
  { to: '/workouts', label: 'Workouts', icon: DumbbellIcon },
  { to: '/friends', label: 'Vrienden', icon: UsersIcon },
  { to: '/profile', label: 'Profiel', icon: UserIcon },
]

export default function BottomNav() {
  return (
    <nav className="bottom-nav">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
          <Icon />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

const svg = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }

function HomeIcon() {
  return <svg {...svg}><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>
}
function DumbbellIcon() {
  return <svg {...svg}><path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" /></svg>
}
function UsersIcon() {
  return <svg {...svg}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.5 3.3-5.5 6.5-5.5s5.9 2 6.5 5.5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.7.8 2.8 2.6 3 5.2" /></svg>
}
function UserIcon() {
  return <svg {...svg}><circle cx="12" cy="8" r="4" /><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6" /></svg>
}
