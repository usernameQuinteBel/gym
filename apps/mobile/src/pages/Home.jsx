import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { WINDOWS_DOWNLOAD, releaseLine, useRelease, useTitle } from '../downloads'
import { AppVideo, ArrowIcon, WindowsIcon, themed, useDark, useReveal } from '../components/Media'
import { CountUp, Tilt, Words, useScrollVars } from '../components/Motion'
import { Showcase, Story } from '../components/Story'

const STORY = [
  {
    short: 'Spieren', title: 'Per spier, niet per spiergroep',
    text: 'Bovenste borst, zijkant van je schouder en onderrug staan apart. Beweeg over een spier en het 3D-lichaam toont waar hij zit en hoeveel sets hij deze week kreeg.',
    video: '/media/spieren.mp4', poster: '/media/spieren.webp', label: 'Over de spieren bewegen, het 3D-lichaam kleurt mee',
  },
  {
    short: 'Schema', title: 'Je schema komt uit Hevy',
    text: 'Gym leest welke workouts je op welke dag doet en toont ze als sjablonen. Per workout zie je welke spieren weinig sets krijgen, met oefeningen om toe te voegen.',
    video: '/media/schema.mp4', poster: '/media/schema.webp', label: 'Door de week klikken op de schemapagina',
  },
  {
    short: 'Groei', title: 'Zie of je sterker wordt',
    text: 'Je geschatte max per spiergroep, je werksets per week en je records. Achter elk icoontje staat in één zin hoe het berekend wordt.',
    video: '/media/groei.mp4', poster: '/media/groei.webp', label: 'De groeipagina met kracht per spiergroep',
  },
]

const MORE = [
  { title: 'Coach', text: 'Vraag welk gewicht je nu pakt of waarom je bench niet stijgt. De coach kent je workouts.', img: '/img/app-coach.webp' },
  { title: 'Start', text: 'Je lichaam, je kalender en je laatste workout zodra je de app opent.', img: '/img/app-home.webp' },
  { title: 'Licht of donker', text: 'Volgt Windows of kies zelf, met een eigen accentkleur.', img: '/img/app-instellingen.webp' },
]

const BodyDemo = lazy(() => import('../components/BodyDemo'))

// Laadt het 3D-model pas als je in de buurt scrolt
function DemoSection() {
  const ref = useRef(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect() } }, { rootMargin: '600px 0px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  return (
    <section ref={ref} className="demo-sec reveal">
      <div className="demo-head">
        <h2>Probeer het lichaam</h2>
        <p>Dit is hetzelfde 3D-model als in de app. Draai het rond, wijs een spier aan, en kies een voorbeelddag.</p>
      </div>
      {near ? <Suspense fallback={<div className="demo demo-wait" />}><BodyDemo /></Suspense> : <div className="demo demo-wait" />}
    </section>
  )
}

const FAQ = [
  ['Kost het iets?', 'Nee. De app, de site en de koppeling met Hevy zijn gratis, en de gratis versie van Hevy is genoeg.'],
  ['Werkt het op een Mac of op mijn gsm?', 'De app is voor Windows 10 en 11. Op je gsm log je in Hevy, en via deze site koppel je die met de app.'],
  ['Ik heb Android, geen iPhone', 'De opdracht om automatisch door te sturen is voor iPhone. Met Android exporteer je in Hevy en upload je het bestand bij Account, of in de app bij Instellingen › Hevy.'],
  ['Moet ik Hevy Pro hebben?', 'Nee. Gym gebruikt de export van Hevy, en die zit in de gratis versie.'],
  ['Waarom waarschuwt Windows bij het installeren?', 'De app is niet bij Microsoft geregistreerd. Klik op Meer informatie en daarna op Toch uitvoeren.'],
]

const STEPS = [
  ['Train met Hevy', 'Log je sets zoals altijd in de gratis Hevy-app op je gsm.'],
  ['Deel naar Gym', 'Exporteer je workouts en kies in het deelmenu de opdracht “Naar Gym”.'],
  ['Open de app', 'Een paar seconden later kleurt het lichaam in Gym volgens je training.'],
]

export default function Home() {
  useTitle(null)
  const rel = useRelease()
  const dark = useDark()
  useReveal()
  useScrollVars()
  return (
    <>
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-text">
          <h1><Words text="Zie wat je training met elke spier doet" /></h1>
          <p className="lead">Je logt in Hevy op je gsm. Gym toont op een 3D-lichaam welke spieren je genoeg traint en welke achterblijven.</p>
          <div className="actions">
            <a className="btn btn-primary btn-big" href={WINDOWS_DOWNLOAD}><WindowsIcon /> Download voor Windows</a>
            <Link className="btn btn-ghost btn-big" to="/app">Zo werkt het <ArrowIcon /></Link>
          </div>
          <p className="note">{releaseLine(rel)}</p>
        </div>
        <div className="hero-media" data-scroll="leave">
          <AppVideo src="/media/tour.mp4" poster="/media/tour.webp" label="Een rondleiding door Gym: start, spieren, schema, workouts en groei" />
        </div>
      </section>

      <section className="facts reveal" aria-label="Kort">
        <div><CountUp to={39} /><span>spieren apart gevolgd</span></div>
        <div><CountUp to={1} suffix=" tik" /><span>om je workouts uit Hevy door te sturen</span></div>
        <div><CountUp to={30} suffix=" dagen" /><span>terugkijken, of alleen deze week</span></div>
      </section>

      <Showcase src="/media/workouts.mp4" poster="/media/workouts.webp" label="Door je workouts klikken, met elke set en elk gewicht"
        title="Elke workout tot op de set" text="Duur, volume, werksets en records, met elk gewicht en elke herhaling uit Hevy." />

      <Story steps={STORY} />

      <DemoSection />

      <section className="how" data-scroll="through">
        <h2 className="reveal">Zo komen je workouts binnen</h2>
        <ol className="how-steps">
          <span className="how-line" aria-hidden="true"><i /></span>
          {STEPS.map(([t, d], i) => (
            <li key={t} className="reveal" style={{ '--d': `${i * 120}ms` }}>
              <span className="how-num">{i + 1}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </li>
          ))}
        </ol>
        <Link className="text-link reveal" to="/hevy">Hevy koppelen <ArrowIcon /></Link>
      </section>

      <section className="more reveal">
        <h2>En verder</h2>
        <div className="cards">
          {MORE.map((m) => (
            <Tilt as={Link} key={m.title} to="/app" className="card">
              <span className="card-shine" aria-hidden="true" />
              <img src={themed(m.img, dark)} alt="" loading="lazy" width="1360" height="840" />
              <div className="card-body">
                <h3>{m.title} <ArrowIcon /></h3>
                <p>{m.text}</p>
              </div>
            </Tilt>
          ))}
        </div>
      </section>

      <section className="faq home-faq">
        <h2 className="reveal">Vragen</h2>
        <div className="faq-list reveal">
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}<span className="faq-plus" aria-hidden="true" /></summary>
              <div className="faq-a"><p>{a}</p></div>
            </details>
          ))}
        </div>
      </section>

      <section className="cta reveal">
        <div>
          <h2>Download Gym</h2>
          <p>Installeer, log in met je account van deze site en koppel Hevy.</p>
        </div>
        <div className="actions">
          <a className="btn btn-primary btn-big" href={WINDOWS_DOWNLOAD}><WindowsIcon /> Download voor Windows</a>
          <Link className="btn btn-ghost btn-big" to="/registreren">Account maken</Link>
        </div>
      </section>
    </>
  )
}
