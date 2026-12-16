import { Link } from 'react-router-dom'
import { WINDOWS_DOWNLOAD } from '../downloads'
import { AppVideo, ArrowIcon, WindowsIcon, useReveal } from '../components/Media'
import { CountUp, Tilt, Words, useScrollVars } from '../components/Motion'

const FEATURES = [
  {
    title: 'Per spier, niet per spiergroep',
    text: 'Bovenste borst, zijkant van je schouder en onderrug staan apart. Beweeg over een spier en het 3D-lichaam toont waar hij zit en hoeveel sets hij deze week kreeg.',
    video: '/media/spieren.mp4', poster: '/media/spieren.webp', label: 'Over de spieren bewegen, het 3D-lichaam kleurt mee',
  },
  {
    title: 'Je schema komt uit Hevy',
    text: 'Gym leest welke workouts je op welke dag doet en toont ze als sjablonen. Per workout zie je welke spieren weinig sets krijgen, met oefeningen om toe te voegen.',
    video: '/media/schema.mp4', poster: '/media/schema.webp', label: 'Door de week klikken op de schemapagina',
  },
  {
    title: 'Zie of je sterker wordt',
    text: 'Je geschatte max per spiergroep, je werksets per week en je records. Achter elk icoontje staat in één zin hoe het berekend wordt.',
    video: '/media/nav.mp4', poster: '/media/nav.webp', label: 'Van het menu naar de groeipagina',
  },
]

const MORE = [
  { title: 'Coach', text: 'Vraag welk gewicht je nu pakt of waarom je bench niet stijgt. De coach kent je workouts.', img: '/img/app-coach.webp' },
  { title: 'Workouts', text: 'Alles wat je deed, per dag, met sets, kilo’s en records.', img: '/img/app-workouts.webp' },
  { title: 'Licht of donker', text: 'Volgt Windows of kies zelf, met een eigen accentkleur.', img: '/img/app-instellingen.webp' },
]

const STEPS = [
  ['Train met Hevy', 'Log je sets zoals altijd in de gratis Hevy-app op je gsm.'],
  ['Deel naar Gym', 'Exporteer je workouts en kies in het deelmenu de opdracht “Naar Gym”.'],
  ['Open de app', 'Een paar seconden later kleurt het lichaam in Gym volgens je training.'],
]

export default function Home() {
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
          <p className="note">Windows 10 en 11 · gratis · 4 MB</p>
        </div>
        <div className="hero-media" data-scroll="leave">
          <AppVideo src="/media/spieren.mp4" poster="/media/spieren.webp" label="Gym in gebruik: over de spieren bewegen en het lichaam draaien" />
        </div>
      </section>

      <section className="facts reveal" aria-label="Kort">
        <div><CountUp to={39} /><span>spieren apart gevolgd</span></div>
        <div><CountUp to={1} suffix=" tik" /><span>om je workouts uit Hevy door te sturen</span></div>
        <div><CountUp to={30} suffix=" dagen" /><span>terugkijken, of alleen deze week</span></div>
      </section>

      <section className="features">
        {FEATURES.map((f, i) => (
          <article key={f.title} className={'feature reveal' + (i % 2 ? ' flip' : '')}>
            <div className="feature-text">
              <h2>{f.title}</h2>
              <p>{f.text}</p>
            </div>
            <div className="feature-media" data-scroll="enter">
              <AppVideo src={f.video} poster={f.poster} label={f.label} />
            </div>
          </article>
        ))}
      </section>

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
      </section>

      <section className="more reveal">
        <h2>En verder</h2>
        <div className="cards">
          {MORE.map((m) => (
            <Tilt as={Link} key={m.title} to="/app" className="card">
              <span className="card-shine" aria-hidden="true" />
              <img src={m.img} alt="" loading="lazy" width="1360" height="840" />
              <div className="card-body">
                <h3>{m.title} <ArrowIcon /></h3>
                <p>{m.text}</p>
              </div>
            </Tilt>
          ))}
        </div>
      </section>

      <section className="hevy-band reveal">
        <div>
          <h2>Je blijft gewoon Hevy gebruiken</h2>
          <p>Gym heeft geen eigen logscherm, dus je wisselt niet van app in de gym. De koppeling maak je één keer op je iPhone, in de app Opdrachten.</p>
          <Link className="text-link" to="/hevy">Hevy koppelen <ArrowIcon /></Link>
        </div>
        <img src="/img/opdracht-klaar.webp" alt="De opdracht Naar Gym in de app Opdrachten" loading="lazy" className="phone-shot" />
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
