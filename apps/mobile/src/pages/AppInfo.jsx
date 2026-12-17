import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { WINDOWS_DOWNLOAD, releaseLine, useRelease, useTitle } from '../downloads'
import { AppShot, ArrowIcon, WindowsIcon, useReveal } from '../components/Media'
import { Words } from '../components/Motion'
import { scrollToEl } from '../smooth'
import { L } from '@gym/shared/i18n'

const PARTS = () => [
  ['home', 'Home', L('Het 3D-lichaam kleurt per spier volgens je sets van de laatste 7 of 30 dagen. Ernaast staan je kalender, de cijfers van deze week en je laatste workout.', 'The 3D body is coloured per muscle by your sets from the last 7 or 30 days. Next to it are your calendar, this week’s numbers and your last workout.'), '/img/app-home.webp'],
  ['spieren', L('Spieren', 'Muscles'), L('39 spieren met hun sets per week. Klik op een spier voor het volume, hoe je kracht de laatste 12 weken veranderde en welke oefeningen hem vooral trainen.', '39 muscles with their sets per week. Click a muscle for its volume, how your strength changed over the last 12 weeks and which exercises train it most.'), '/img/app-spieren.webp'],
  ['groei', L('Groei', 'Progress'), L('Je kracht per spiergroep, je werksets per week, je records en de oefeningen waarin je het meest vooruitgaat.', 'Your strength per muscle group, your working sets per week, your records and the exercises where you improve most.'), '/img/app-groei.webp'],
  ['schema', L('Schema', 'Schedule'), L('Gym leest uit Hevy welke workouts je op welke dag doet. Per workout zie je de oefeningen, sets en kilo’s, en welke spieren weinig sets krijgen.', 'Gym reads from Hevy which workouts you do on which day. For each workout you see the exercises, sets and weights, and which muscles get few sets.'), '/img/app-schema.webp'],
  ['workouts', 'Workouts', L('Alles wat je gedaan hebt, per dag, met elke set, elk gewicht en je records.', 'Everything you did, per day, with every set, every weight and your records.'), '/img/app-workouts.webp'],
  ['coach', 'Coach', L('Een AI-coach die je trainingen, je doel en je rep-bereik kent. Vraag welk gewicht je nu pakt op de bench of hoe je bredere schouders krijgt.', 'An AI coach that knows your training, your goal and your rep range. Ask which weight to use on the bench next or how to get wider shoulders.'), '/img/app-coach.webp'],
  ['fotos', L('Foto’s', 'Photos'), L('Voortgangsfoto’s naast elkaar. De coach schrijft bij elke foto wat goed gaat en wat beter kan aan je lichaam.', 'Progress photos side by side. For each photo the coach writes what is going well and what could improve about your physique.'), null],
  ['instellingen', L('Instellingen', 'Settings'), L('Licht of donker, een eigen accentkleur, je doel en rep-bereik, je supplementen en de koppeling met Hevy.', 'Light or dark, your own accent colour, your goal and rep range, your supplements and the Hevy link.'), '/img/app-instellingen.webp'],
]

const INSTALL = () => [
  ['Download', L('Haal Gym-Windows-setup.exe binnen, een klein bestand van een paar MB.', 'Get Gym-Windows-setup.exe, a small file of a few MB.')],
  [L('Open het bestand', 'Open the file'), L('Toont Windows “Windows heeft uw pc beschermd”, klik dan op Meer informatie en daarna op Toch uitvoeren. De app is niet bij Microsoft geregistreerd.', 'If Windows shows “Windows protected your PC”, click More info and then Run anyway. The app is not registered with Microsoft.')],
  [L('Log in', 'Sign in'), L('Met het account dat je op deze site maakt.', 'With the account you create on this site.')],
  [L('Koppel Hevy', 'Link Hevy'), L('Eén keer op je iPhone, daarna komen je workouts vanzelf binnen.', 'Once on your iPhone, after that your workouts come in by themselves.')],
]

export default function AppInfo() {
  useTitle(L('De app', 'The app'))
  const rel = useRelease()
  useReveal()
  const [active, setActive] = useState('home')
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
        <h1><Words text={L('Alles wat de app doet', 'Everything the app does')} /></h1>
        <p className="lead">{L('Gym draait op je pc. Je workouts komen uit Hevy, en de app rekent uit wat ze met elke spier doen.', 'Gym runs on your PC. Your workouts come from Hevy, and the app works out what they do to every muscle.')}</p>
        <div className="actions">
          <a className="btn btn-primary btn-big" href={WINDOWS_DOWNLOAD}><WindowsIcon /> {L('Download voor Windows', 'Download for Windows')}</a>
          <a className="btn btn-ghost btn-big" href="#installeren" onClick={(e) => { e.preventDefault(); scrollToEl(document.getElementById('installeren'), -90) }}>{L('Installeren', 'Install')} <ArrowIcon /></a>
        </div>
        <p className="note">{releaseLine(rel)}</p>
      </header>

      <div className="tour">
        <nav className="tour-nav" aria-label={L('Onderdelen van de app', 'Parts of the app')}>
          {PARTS().map(([id, t]) => (
            <a key={id} href={`#${id}`} className={active === id ? 'on' : ''}
              onClick={(e) => { e.preventDefault(); scrollToEl(refs.current[id], -100) }}>{t}</a>
          ))}
        </nav>
        <div className="tour-parts">
          {PARTS().map(([id, t, d, img], i) => (
            <section key={id} id={id} ref={(el) => (refs.current[id] = el)} className={'tour-part reveal' + (img ? '' : ' no-img')}>
              <div className="tour-text">
                <span className="story-num">{String(i + 1).padStart(2, '0')}</span>
                <h2>{t}</h2>
                <p>{d}</p>
              </div>
              {img && <AppShot src={img} alt={L(`De pagina ${t} in Gym`, `The ${t} page in Gym`)} />}
            </section>
          ))}
        </div>
      </div>

      <section id="installeren" className="install">
        <h2 className="reveal">{L('Installeren', 'Install')}</h2>
        <ol className="install-steps">
          {INSTALL().map(([t, d], i) => (
            <li key={t} className="reveal" style={{ '--d': `${i * 90}ms` }}>
              <span className="how-num">{i + 1}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </li>
          ))}
        </ol>
        <div className="actions reveal">
          <a className="btn btn-primary btn-big" href={WINDOWS_DOWNLOAD}><WindowsIcon /> {L('Download voor Windows', 'Download for Windows')}</a>
          <Link className="btn btn-ghost btn-big" to="/registreren">{L('Account maken', 'Create account')}</Link>
          <Link className="btn btn-ghost btn-big" to="/hevy">{L('Hevy koppelen', 'Link Hevy')} <ArrowIcon /></Link>
        </div>
      </section>

      <p className="credits reveal">
        {L('3D-model', '3D model')}: <a href="https://github.com/LluisV/Z-Anatomy" target="_blank" rel="noreferrer">Z-Anatomy</a> (CC BY-SA 4.0)
        {L(' en ', ' and ')}<a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/" target="_blank" rel="noreferrer">BodyParts3D</a> (CC BY 4.0).
        {L(' Oefenbeelden', ' Exercise images')}: <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">Free Exercise DB</a>.
      </p>
    </>
  )
}
