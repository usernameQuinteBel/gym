import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { WINDOWS_DOWNLOAD } from '../downloads'
import { WindowsIcon } from './Media'
import { getLenis, scrollTop, startSmooth } from '../smooth'
import { useButtonFx, usePageTransitions, useScrollProgress } from '../fx'
import { L } from '@gym/shared/i18n'
import LangSwitch from './LangSwitch'

export default function Layout() {
  const { session } = useAuth()
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const topRef = useRef(null)
  const navRef = useRef(null)
  const [bar, setBar] = useState(null)
  usePageTransitions(navigate)
  useButtonFx()
  useScrollProgress(topRef)

  // Eén lijn onder het menu die naar de actieve of aangewezen link schuift
  const place = (el) => {
    if (!el || !navRef.current) return setBar((b) => b && { ...b, on: false })
    const n = navRef.current.getBoundingClientRect(), r = el.getBoundingClientRect()
    setBar({ x: r.left - n.left, w: r.width, on: true })
  }
  const toActive = () => place(navRef.current?.querySelector('a.active:not(.btn)'))
  useLayoutEffect(() => { toActive() }, [pathname])
  useEffect(() => { addEventListener('resize', toActive); return () => removeEventListener('resize', toActive) })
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
      <NavLink to="/app">{L('De app', 'The app')}</NavLink>
      <NavLink to="/hevy">{L('Hevy koppelen', 'Link Hevy')}</NavLink>
      {session ? <NavLink to="/account">Account</NavLink> : <NavLink to="/inloggen">{L('Inloggen', 'Sign in')}</NavLink>}
    </>
  )

  return (
    <>
      <a className="skip" href="#inhoud">{L('Naar de inhoud', 'Skip to content')}</a>
      <header ref={topRef} className={'top' + (scrolled ? ' scrolled' : '') + (open ? ' menu-open' : '')}>
        <div className="wrap top-inner">
          <Link to="/" className="brand">Gym</Link>
          <nav ref={navRef} className="nav" aria-label={L('Hoofdmenu', 'Main menu')}
            onMouseOver={(e) => { const a = e.target.closest('a:not(.btn)'); if (a) place(a) }} onMouseLeave={toActive}>
            {bar && <span className={'nav-bar' + (bar.on ? ' on' : '')} style={{ transform: `translateX(${bar.x}px)`, width: bar.w }} aria-hidden="true" />}
            {links}
            <LangSwitch />
            <a className="btn btn-primary btn-small" href={WINDOWS_DOWNLOAD}><WindowsIcon /> Download</a>
          </nav>
          <button type="button" className="burger" aria-expanded={open} aria-controls="gsm-menu" aria-label={open ? L('Menu sluiten', 'Close menu') : L('Menu openen', 'Open menu')} onClick={() => setOpen(!open)}>
            <i /><i />
          </button>
        </div>
        <span className="progress" aria-hidden="true" />
      </header>
      <div id="gsm-menu" className={'sheet' + (open ? ' open' : '')} aria-hidden={!open}>
        <nav aria-label="Menu">
          <NavLink to="/" end>{L('Start', 'Home')}</NavLink>
          {links}
        </nav>
        <LangSwitch className="lang-big" />
        <a className="btn btn-primary btn-big" href={WINDOWS_DOWNLOAD} tabIndex={open ? 0 : -1}><WindowsIcon /> {L('Download voor Windows', 'Download for Windows')}</a>
      </div>
      <main id="inhoud" className="wrap main page-in" key={pathname}>
        <Outlet />
      </main>
      <footer className="foot">
        <div className="wrap foot-grid">
          <div className="foot-brand">
            <Link to="/" className="brand">Gym</Link>
            <p>{L('Zie op een 3D-lichaam wat je training met elke spier doet.', 'See on a 3D body what your training does to every muscle.')}</p>
          </div>
          <div>
            <h3>App</h3>
            <Link to="/app">{L('Wat de app doet', 'What the app does')}</Link>
            <Link to="/app#installeren">{L('Installeren', 'Install')}</Link>
            <a href={WINDOWS_DOWNLOAD}>Download</a>
          </div>
          <div>
            <h3>Hevy</h3>
            <Link to="/hevy">{L('Koppelen', 'Link')}</Link>
            {session ? <Link to="/account">Account</Link> : <Link to="/inloggen">{L('Inloggen', 'Sign in')}</Link>}
            {!session && <Link to="/registreren">{L('Account maken', 'Create account')}</Link>}
          </div>
        </div>
        <div className="wrap foot-base">
          <span className="foot-left">© {new Date().getFullYear()} Gym <LangSwitch /></span>
          <button type="button" className="to-top" onClick={() => { const l = getLenis(); l ? l.scrollTo(0, { duration: 1.4 }) : window.scrollTo({ top: 0, behavior: 'smooth' }) }}>{L('Naar boven', 'Back to top')} ↑</button>
        </div>
      </footer>
    </>
  )
}
