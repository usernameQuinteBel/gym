import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { WINDOWS_DOWNLOAD, releaseLine, useRelease, useTitle } from '../downloads'
import { AppVideo, ArrowIcon, WindowsIcon, themed, useDark, useReveal } from '../components/Media'
import { CountUp, Tilt, Words, useScrollVars } from '../components/Motion'
import { Showcase, Story } from '../components/Story'
import { L } from '@gym/shared/i18n'

const STORY = () => [
  {
    short: L('Spieren', 'Muscles'), title: L('Per spier, niet per spiergroep', 'Per muscle, not per muscle group'),
    text: L('Bovenste borst, zijkant van je schouder en onderrug staan apart. Beweeg over een spier en het 3D-lichaam toont waar hij zit en hoeveel sets hij deze week kreeg.', 'Upper chest, side delts and lower back each get their own count. Hover a muscle and the 3D body shows where it sits and how many sets it got this week.'),
    video: '/media/spieren.mp4', poster: '/media/spieren.webp', label: L('Over de spieren bewegen, het 3D-lichaam kleurt mee', 'Hovering over muscles, the 3D body lights up'),
  },
  {
    short: L('Schema', 'Schedule'), title: L('Je schema komt uit Hevy', 'Your schedule comes from Hevy'),
    text: L('Gym leest welke workouts je op welke dag doet en toont ze als sjablonen. Per workout zie je welke spieren weinig sets krijgen, met oefeningen om toe te voegen.', 'Gym reads which workouts you do on which day and shows them as templates. For each workout you see which muscles get few sets, with exercises to add.'),
    video: '/media/schema.mp4', poster: '/media/schema.webp', label: L('Door de week klikken op de schemapagina', 'Clicking through the week on the schedule page'),
  },
  {
    short: L('Groei', 'Progress'), title: L('Zie of je sterker wordt', 'See whether you get stronger'),
    text: L('Je geschatte max per spiergroep, je werksets per week en je records. Achter elk icoontje staat in één zin hoe het berekend wordt.', 'Your estimated max per muscle group, your working sets per week and your records. Each info icon explains in one sentence how it is calculated.'),
    video: '/media/groei.mp4', poster: '/media/groei.webp', label: L('De groeipagina met kracht per spiergroep', 'The progress page with strength per muscle group'),
  },
]

const MORE = () => [
  { title: 'Coach', text: L('Vraag welk gewicht je nu pakt of waarom je bench niet stijgt. De coach kent je workouts.', 'Ask which weight to use next or why your bench is stuck. The coach knows your workouts.'), img: '/img/app-coach.webp' },
  { title: L('Start', 'Home'), text: L('Je lichaam, je kalender en je laatste workout zodra je de app opent.', 'Your body, your calendar and your last workout as soon as you open the app.'), img: '/img/app-home.webp' },
  { title: L('Licht of donker', 'Light or dark'), text: L('Volgt Windows of kies zelf, met een eigen accentkleur.', 'Follows Windows or pick it yourself, with your own accent colour.'), img: '/img/app-instellingen.webp' },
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
        <h2>{L('Probeer het lichaam', 'Try the body')}</h2>
        <p>{L('Dit is hetzelfde 3D-model als in de app. Draai het rond, wijs een spier aan, en kies een voorbeelddag.', 'This is the same 3D model as in the app. Spin it around, point at a muscle and pick an example day.')}</p>
      </div>
      {near ? <Suspense fallback={<div className="demo demo-wait" />}><BodyDemo /></Suspense> : <div className="demo demo-wait" />}
    </section>
  )
}

const FAQ = () => [
  [L('Kost het iets?', 'Does it cost anything?'), L('Nee. De app, de site en de koppeling met Hevy zijn gratis, en de gratis versie van Hevy is genoeg.', 'No. The app, the site and the Hevy link are free, and the free version of Hevy is enough.')],
  [L('Werkt het op een Mac of op mijn gsm?', 'Does it work on a Mac or on my phone?'), L('De app is voor Windows 10 en 11. Op je gsm log je in Hevy, en via deze site koppel je die met de app.', 'The app is for Windows 10 and 11. On your phone you log in Hevy, and through this site you link it to the app.')],
  [L('Ik heb Android, geen iPhone', 'I have Android, not an iPhone'), L('De opdracht om automatisch door te sturen is voor iPhone. Met Android exporteer je in Hevy en upload je het bestand bij Account, of in de app bij Instellingen › Hevy.', 'The shortcut that sends workouts automatically is for iPhone. On Android you export in Hevy and upload the file under Account, or in the app under Settings › Hevy.')],
  [L('Moet ik Hevy Pro hebben?', 'Do I need Hevy Pro?'), L('Nee. Gym gebruikt de export van Hevy, en die zit in de gratis versie.', 'No. Gym uses the Hevy export, which is part of the free version.')],
  [L('Waarom waarschuwt Windows bij het installeren?', 'Why does Windows warn me when installing?'), L('De app is niet bij Microsoft geregistreerd. Klik op Meer informatie en daarna op Toch uitvoeren.', 'The app is not registered with Microsoft. Click More info and then Run anyway.')],
]

const STEPS = () => [
  [L('Train met Hevy', 'Train with Hevy'), L('Log je sets zoals altijd in de gratis Hevy-app op je gsm.', 'Log your sets as usual in the free Hevy app on your phone.')],
  [L('Deel naar Gym', 'Share to Gym'), L('Exporteer je workouts en kies in het deelmenu de opdracht “Naar Gym”.', 'Export your workouts and pick the “Naar Gym” shortcut in the share sheet.')],
  [L('Open de app', 'Open the app'), L('Een paar seconden later kleurt het lichaam in Gym volgens je training.', 'A few seconds later the body in Gym is coloured by your training.')],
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
          <h1><Words text={L('Zie wat je training met elke spier doet', 'See what your training does to every muscle')} /></h1>
          <p className="lead">{L('Je logt in Hevy op je gsm. Gym toont op een 3D-lichaam welke spieren je genoeg traint en welke achterblijven.', 'You log in Hevy on your phone. Gym shows on a 3D body which muscles you train enough and which ones lag behind.')}</p>
          <div className="actions">
            <a className="btn btn-primary btn-big" href={WINDOWS_DOWNLOAD}><WindowsIcon /> {L('Download voor Windows', 'Download for Windows')}</a>
            <Link className="btn btn-ghost btn-big" to="/app">{L('Zo werkt het', 'How it works')} <ArrowIcon /></Link>
          </div>
          <p className="note">{releaseLine(rel)}</p>
        </div>
        <div className="hero-media" data-scroll="leave">
          <AppVideo src="/media/tour.mp4" poster="/media/tour.webp" label={L('Een rondleiding door Gym: start, spieren, schema, workouts en groei', 'A tour of Gym: home, muscles, schedule, workouts and progress')} />
        </div>
      </section>

      <section className="facts reveal" aria-label={L('Kort', 'In short')}>
        <div><CountUp to={39} /><span>{L('spieren apart gevolgd', 'muscles tracked separately')}</span></div>
        <div><CountUp to={1} suffix={L(' tik', ' tap')} /><span>{L('om je workouts uit Hevy door te sturen', 'to send your workouts from Hevy')}</span></div>
        <div><CountUp to={30} suffix={L(' dagen', ' days')} /><span>{L('terugkijken, of alleen deze week', 'of history, or just this week')}</span></div>
      </section>

      <Showcase src="/media/workouts.mp4" poster="/media/workouts.webp" label={L('Door je workouts klikken, met elke set en elk gewicht', 'Clicking through your workouts, with every set and weight')}
        title={L('Elke workout tot op de set', 'Every workout down to the set')} text={L('Duur, volume, werksets en records, met elk gewicht en elke herhaling uit Hevy.', 'Duration, volume, working sets and records, with every weight and rep from Hevy.')} />

      <Story steps={STORY()} />

      <DemoSection />

      <section className="how" data-scroll="through">
        <h2 className="reveal">{L('Zo komen je workouts binnen', 'How your workouts get in')}</h2>
        <ol className="how-steps">
          <span className="how-line" aria-hidden="true"><i /></span>
          {STEPS().map(([t, d], i) => (
            <li key={t} className="reveal" style={{ '--d': `${i * 120}ms` }}>
              <span className="how-num">{i + 1}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </li>
          ))}
        </ol>
        <Link className="text-link reveal" to="/hevy">{L('Hevy koppelen', 'Link Hevy')} <ArrowIcon /></Link>
      </section>

      <section className="more reveal">
        <h2>{L('En verder', 'And more')}</h2>
        <div className="cards">
          {MORE().map((m) => (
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
        <h2 className="reveal">{L('Vragen', 'Questions')}</h2>
        <div className="faq-list reveal">
          {FAQ().map(([q, a]) => (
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
          <p>{L('Installeer, log in met je account van deze site en koppel Hevy.', 'Install it, sign in with your account from this site and link Hevy.')}</p>
        </div>
        <div className="actions">
          <a className="btn btn-primary btn-big" href={WINDOWS_DOWNLOAD}><WindowsIcon /> {L('Download voor Windows', 'Download for Windows')}</a>
          <Link className="btn btn-ghost btn-big" to="/registreren">{L('Account maken', 'Create account')}</Link>
        </div>
      </section>
    </>
  )
}
