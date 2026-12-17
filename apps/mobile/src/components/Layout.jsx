import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { WINDOWS_DOWNLOAD } from '../downloads'
import { WindowsIcon } from './Media'
import { getLenis, scrollTop, startSmooth } from '../smooth'

export default function Layout() {
  const { session } = useAuth()
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => { startSmooth() }, [])
  useEffect(() => { scrollTop(); setOpen(false) }, [pathname])
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  // Menu open op gsm: pagina eronder staat stil, Escape sluit
  useEffect(() => {
    const l = getLenis()
    if (open) { l?.stop(); document.body.style.overflow = 'hidden' } else { l?.start(); document.body.style.overflow = '' }
    const key = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open])

  const links = (
    <>
      <NavLink to="/app">De app</NavLink>
      <NavLink to="/hevy">Hevy koppelen</NavLink>
      {session ? <NavLink to="/account">Account</NavLink> : <NavLink to="/inloggen">Inloggen</NavLink>}
    </>
  )

  return (
    <>
      <a className="skip" href="#inhoud">Naar de inhoud</a>
      <header className={'top' + (scrolled ? ' scrolled' : '') + (open ? ' menu-open' : '')}>
        <div className="wrap top-inner">
          <Link to="/" className="brand">Gym</Link>
          <nav className="nav" aria-label="Hoofdmenu">
            {links}
            <a className="btn btn-primary btn-small" href={WINDOWS_DOWNLOAD}><WindowsIcon /> Download</a>
          </nav>
          <button type="button" className="burger" aria-expanded={open} aria-controls="gsm-menu" aria-label={open ? 'Menu sluiten' : 'Menu openen'} onClick={() => setOpen(!open)}>
            <i /><i />
          </button>
        </div>
      </header>
      <div id="gsm-menu" className={'sheet' + (open ? ' open' : '')} aria-hidden={!open}>
        <nav aria-label="Menu">
          <NavLink to="/" end>Start</NavLink>
          {links}
        </nav>
        <a className="btn btn-primary btn-big" href={WINDOWS_DOWNLOAD} tabIndex={open ? 0 : -1}><WindowsIcon /> Download voor Windows</a>
      </div>
      <main id="inhoud" className="wrap main page-in" key={pathname}>
        <Outlet />
      </main>
      <footer className="foot">
        <div className="wrap foot-grid">
          <div className="foot-brand">
            <Link to="/" className="brand">Gym</Link>
            <p>Zie op een 3D-lichaam wat je training met elke spier doet.</p>
          </div>
          <div>
            <h3>App</h3>
            <Link to="/app">Wat de app doet</Link>
            <Link to="/app#installeren">Installeren</Link>
            <a href={WINDOWS_DOWNLOAD}>Download</a>
          </div>
          <div>
            <h3>Hevy</h3>
            <Link to="/hevy">Koppelen</Link>
            {session ? <Link to="/account">Account</Link> : <Link to="/inloggen">Inloggen</Link>}
            {!session && <Link to="/registreren">Account maken</Link>}
          </div>
        </div>
        <div className="wrap foot-base">
          <span>© {new Date().getFullYear()} Gym</span>
          <button type="button" className="to-top" onClick={() => { const l = getLenis(); l ? l.scrollTo(0, { duration: 1.4 }) : window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Naar boven ↑</button>
        </div>
      </footer>
    </>
  )
}
