import { useTitle } from '../downloads'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import HevyLink from '../components/HevyLink'
import { useReveal } from '../components/Media'
import { Words } from '../components/Motion'

const SEND = [
  ['Exporteer in Hevy', <>Ga naar <b>Profiel</b>, tik op het tandwiel, kies <b>Export &amp; Import Data</b> en dan <b>Export Workouts</b>.</>],
  ['Kies Naar Gym', <>Tik in het deelmenu op <b>Naar Gym</b>. Staat hij er niet, veeg door de rij of tik op <b>Wijzig acties</b>.</>],
  ['Klaar', <>Na een paar seconden krijg je een melding, bijvoorbeeld “3 nieuwe workouts”. Wat er al stond, wordt overgeslagen.</>],
]

const FAQ = [
  ['“Je sleutel klopt niet”', 'De link is oud of niet helemaal geplakt. Maak in stap 4 een nieuwe link en plak die opnieuw in het vakje URL.'],
  ['“Dit lijkt geen Hevy-export”', <>Je deelde een ander bestand. Gebruik <b>Export Workouts</b>, niet <b>Export Measurements</b>.</>],
  ['Geen “Invoer opdracht” bij Kies variabele', 'Stap 2 staat nog niet aan.'],
  ['Liever zonder opdracht', <>Bewaar de export in Bestanden en upload hem bij <Link to="/account">Account</Link>, of in de app bij Instellingen › Hevy.</>],
]

// Lijn langs de stappen die zich vult tijdens het scrollen
function useLine(selector) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = document.querySelector(selector)
    if (!el) return
    let raf = 0
    const run = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const p = (window.innerHeight * 0.6 - r.top) / r.height
      el.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3))
      el.querySelectorAll(':scope > li').forEach((li) => li.classList.toggle('done', li.getBoundingClientRect().top < window.innerHeight * 0.6))
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(run) }
    run(); window.addEventListener('scroll', on, { passive: true })
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [selector])
}

export default function Hevy() {
  useTitle('Hevy koppelen')
  useReveal()
  useLine('.timeline')
  return (
    <>
      <header className="page-hero split">
        <div>
          <h1><Words text="Hevy koppelen" /></h1>
          <p className="lead">Eén keer een opdracht maken op je iPhone. Daarna deel je je Hevy-export met die opdracht, en je workouts staan in Gym.</p>
          <ul className="chips">
            <li>Gratis versie van Hevy</li>
            <li>App Opdrachten, staat al op je iPhone</li>
            <li>5 minuten</li>
          </ul>
        </div>
        <figure className="phone-wrap">
          <img className="phone-shot" src="/img/opdracht-klaar.webp" width="555" height="955" alt="De opdracht Naar Gym met drie blokken: Ontvang uit Deelpaneel, Haal inhoud van URL op, en Toon melding met Inhoud van URL" />
          <figcaption>Zo ziet de opdracht eruit als ze klaar is. Alleen het vakje URL is hier nog leeg.</figcaption>
        </figure>
      </header>

      <section className="guide-sec">
        <h2 className="reveal">De opdracht maken</h2>
        <ol className="timeline">
          <span className="timeline-line" aria-hidden="true"><i /></span>
          <li className="reveal">
            <h3>Maak de opdracht</h3>
            <p>Open <b>Opdrachten</b> en tik rechtsboven op <b>+</b>. Tik bovenaan op de naam, kies <b>Wijzig naam</b> en typ <b>Naar Gym</b>.</p>
          </li>
          <li className="reveal">
            <h3>Laat ze bestanden ontvangen</h3>
            <p>Tik onderaan op <b>ⓘ</b>, zet <b>Toon in deelpaneel</b> aan en tik op <b>Gereed</b>. Bovenaan staat nu <b>Ontvang … uit Deelpaneel</b>.</p>
          </li>
          <li className="reveal">
            <h3>Voeg de actie toe</h3>
            <p>Typ onderaan bij <b>Zoek taken</b> het woord <b>URL</b> en tik op <b>Haal inhoud van URL op</b>.</p>
          </li>
          <li className="reveal key-step">
            <h3>Plak je link in het vakje URL</h3>
            <p>Maak hier je link en tik op <b>Kopieer link</b>. Ga terug naar Opdrachten, tik op het blauwe vakje <b>URL</b> en plak.</p>
            <HevyLink back="/hevy" />
          </li>
          <li className="reveal">
            <h3>Stel de actie in</h3>
            <p>Tik op het pijltje naast <b>op</b> en zet:</p>
            <dl className="kv">
              <div><dt>Methode</dt><dd>POST</dd></div>
              <div><dt>Kopteksten</dt><dd>niets</dd></div>
              <div><dt>Vraag om hoofdtekst</dt><dd>Bestand</dd></div>
              <div><dt>Bestand</dt><dd><b>Kies variabele</b> › <b>Invoer opdracht</b></dd></div>
            </dl>
          </li>
          <li className="reveal">
            <h3>Toon het resultaat</h3>
            <p>Voeg <b>Toon melding</b> toe. Tik op de tekst erin, wis die en kies de variabele <b>Inhoud van URL</b>. Tik op <b>Gereed</b>.</p>
          </li>
        </ol>
      </section>

      <section className="send">
        <h2 className="reveal">Workouts sturen</h2>
        <div className="send-cards">
          {SEND.map(([t, d], i) => (
            <article key={t} className="send-card reveal" style={{ '--d': `${i * 90}ms` }}>
              <span className="how-num">{i + 1}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="faq">
        <h2 className="reveal">Werkt het niet?</h2>
        <div className="faq-list reveal">
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}<span className="faq-plus" aria-hidden="true" /></summary>
              <div className="faq-a"><p>{a}</p></div>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}
