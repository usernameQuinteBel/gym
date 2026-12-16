import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { WINDOWS_DOWNLOAD } from '../downloads'

export default function Layout() {
  const { session } = useAuth()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return (
    <>
      <header className="top">
        <div className="wrap top-inner">
          <Link to="/" className="brand">Gym</Link>
          <nav className="nav" aria-label="Hoofdmenu">
            <NavLink to="/app">De app</NavLink>
            <NavLink to="/hevy">Hevy koppelen</NavLink>
            {session ? <NavLink to="/account">Account</NavLink> : <NavLink to="/inloggen">Inloggen</NavLink>}
            <a className="btn btn-primary btn-small" href={WINDOWS_DOWNLOAD}>Download</a>
          </nav>
        </div>
      </header>
      <main className="wrap main">
        <Outlet />
      </main>
      <footer className="foot">
        <div className="wrap foot-inner">
          <span>Gym, een app van Quinte en vrienden.</span>
          <span>
            3D-model: <a href="https://github.com/LluisV/Z-Anatomy" target="_blank" rel="noreferrer">Z-Anatomy</a> (CC BY-SA 4.0)
            en <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/" target="_blank" rel="noreferrer">BodyParts3D</a>.
            Oefenbeelden: <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">Free Exercise DB</a>.
          </span>
        </div>
      </footer>
    </>
  )
}
