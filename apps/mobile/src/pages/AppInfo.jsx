import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { WINDOWS_DOWNLOAD, releaseLine, useRelease, useTitle } from '../downloads'
import { AppShot, ArrowIcon, WindowsIcon, useReveal } from '../components/Media'
import { Words } from '../components/Motion'
import { scrollToEl } from '../smooth'

const PARTS = [
  ['home', 'Home', 'Het 3D-lichaam kleurt per spier volgens je sets van de laatste 7 of 30 dagen. Ernaast staan je kalender, de cijfers van deze week en je laatste workout.', '/img/app-home.webp'],
  ['spieren', 'Spieren', '39 spieren met hun sets per week. Klik op een spier voor het volume, hoe je kracht de laatste 12 weken veranderde en welke oefeningen hem vooral trainen.', '/img/app-spieren.webp'],
  ['groei', 'Groei', 'Je kracht per spiergroep, je werksets per week, je records en de oefeningen waarin je het meest vooruitgaat.', '/img/app-groei.webp'],
  ['schema', 'Schema', 'Gym leest uit Hevy welke workouts je op welke dag doet. Per workout zie je de oefeningen, sets en kilo’s, en welke spieren weinig sets krijgen.', '/img/app-schema.webp'],
  ['workouts', 'Workouts', 'Alles wat je gedaan hebt, per dag, met elke set, elk gewicht en je records.', '/img/app-workouts.webp'],
  ['coach', 'Coach', 'Een AI-coach die je trainingen, je doel en je rep-bereik kent. Vraag welk gewicht je nu pakt op de bench of hoe je bredere schouders krijgt.', '/img/app-coach.webp'],
  ['fotos', 'Foto’s', 'Voortgangsfoto’s naast elkaar. De coach schrijft bij elke foto wat goed gaat en wat beter kan aan je lichaam.', null],
  ['instellingen', 'Instellingen', 'Licht of donker, een eigen accentkleur, je doel en rep-bereik, je supplementen en de koppeling met Hevy.', '/img/app-instellingen.webp'],
]

const INSTALL = [
  ['Download', 'Haal Gym-Windows-setup.exe binnen, een klein bestand van een paar MB.'],
  ['Open het bestand', 'Toont Windows “Windows heeft uw pc beschermd”, klik dan op Meer informatie en daarna op Toch uitvoeren. De app is niet bij Microsoft geregistreerd.'],
  ['Log in', 'Met het account dat je op deze site maakt.'],
  ['Koppel Hevy', 'Eén keer op je iPhone, daarna komen je workouts vanzelf binnen.'],
]

export default function AppInfo() {
  useTitle('De app')
  const rel = useRelease()
  useReveal()
  const [active, setActive] = useState(PARTS[0][0])
  const refs = useRef({})
  useEffect(() => {
    if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) setTimeout(() => scrollToEl(el, -90), 350) }
  }, [])
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-40% 0px -55% 0px' })
    Object.values(refs.current).forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <>
      <header className="page-hero">
        <h1><Words text="Alles wat de app doet" /></h1>
        <p className="lead">Gym draait op je pc. Je workouts komen uit Hevy, en de app rekent uit wat ze met elke spier doen.</p>
        <div className="actions">
          <a className="btn btn-primary btn-big" href={WINDOWS_DOWNLOAD}><WindowsIcon /> Download voor Windows</a>
          <a className="btn btn-ghost btn-big" href="#installeren" onClick={(e) => { e.preventDefault(); scrollToEl(document.getElementById('installeren'), -90) }}>Installeren <ArrowIcon /></a>
        </div>
        <p className="note">{releaseLine(rel)}</p>
      </header>

      <div className="tour">
        <nav className="tour-nav" aria-label="Onderdelen van de app">
          {PARTS.map(([id, t]) => (
            <a key={id} href={`#${id}`} className={active === id ? 'on' : ''}
              onClick={(e) => { e.preventDefault(); scrollToEl(refs.current[id], -100) }}>{t}</a>
          ))}
        </nav>
        <div className="tour-parts">
          {PARTS.map(([id, t, d, img], i) => (
            <section key={id} id={id} ref={(el) => (refs.current[id] = el)} className={'tour-part reveal' + (img ? '' : ' no-img')}>
              <div className="tour-text">
                <span className="story-num">{String(i + 1).padStart(2, '0')}</span>
                <h2>{t}</h2>
                <p>{d}</p>
              </div>
              {img && <AppShot src={img} alt={`De pagina ${t} in Gym`} />}
            </section>
          ))}
        </div>
      </div>

      <section id="installeren" className="install">
        <h2 className="reveal">Installeren</h2>
        <ol className="install-steps">
          {INSTALL.map(([t, d], i) => (
            <li key={t} className="reveal" style={{ '--d': `${i * 90}ms` }}>
              <span className="how-num">{i + 1}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </li>
          ))}
        </ol>
        <div className="actions reveal">
          <a className="btn btn-primary btn-big" href={WINDOWS_DOWNLOAD}><WindowsIcon /> Download voor Windows</a>
          <Link className="btn btn-ghost btn-big" to="/registreren">Account maken</Link>
          <Link className="btn btn-ghost btn-big" to="/hevy">Hevy koppelen <ArrowIcon /></Link>
        </div>
      </section>

      <p className="credits reveal">
        3D-model: <a href="https://github.com/LluisV/Z-Anatomy" target="_blank" rel="noreferrer">Z-Anatomy</a> (CC BY-SA 4.0)
        en <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/" target="_blank" rel="noreferrer">BodyParts3D</a> (CC BY 4.0).
        Oefenbeelden: <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">Free Exercise DB</a>.
      </p>
    </>
  )
}
