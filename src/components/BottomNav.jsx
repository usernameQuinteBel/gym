import { NavLink } from 'react-router-dom'
import { FriendsTab, HomeTab, ProfileTab, WorkoutTab } from './Icons'

const items = [
  { to: '/', label: 'Home', Icon: HomeTab, end: true },
  { to: '/workouts', label: 'Workouts', Icon: WorkoutTab },
  { to: '/friends', label: 'Vrienden', Icon: FriendsTab },
  { to: '/profile', label: 'Profiel', Icon: ProfileTab },
]

export default function BottomNav() {
  return (
    <nav className="tabbar" aria-label="Hoofdmenu">
      {items.map(({ to, label, Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => 'tab' + (isActive ? ' active' : '')}>
          {({ isActive }) => (
            <>
              <Icon active={isActive} />
              <span>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
