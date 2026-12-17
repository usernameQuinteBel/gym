import { useTitle } from '../downloads'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import HevyLink from '../components/HevyLink'
import { useReveal } from '../components/Media'
import { Words } from '../components/Motion'
import { L } from '@gym/shared/i18n'

const SEND = () => [
  [L('Exporteer in Hevy', 'Export in Hevy'), L(<>Ga naar <b>Profiel</b>, tik op het tandwiel, kies <b>Export &amp; Import Data</b> en dan <b>Export Workouts</b>.</>, <>Go to <b>Profile</b>, tap the gear, choose <b>Export &amp; Import Data</b> and then <b>Export Workouts</b>.</>)],
  [L('Kies Naar Gym', 'Pick Naar Gym'), L(<>Tik in het deelmenu op <b>Naar Gym</b>. Staat hij er niet, veeg door de rij of tik op <b>Wijzig acties</b>.</>, <>In the share sheet tap <b>Naar Gym</b>. If it’s not there, swipe through the row or tap <b>Edit Actions</b>.</>)],
  [L('Klaar', 'Done'), L(<>Na een paar seconden krijg je een melding, bijvoorbeeld “3 nieuwe workouts”. Wat er al stond, wordt overgeslagen.</>, <>After a few seconds you get a notification, for example “3 nieuwe workouts”. Anything already in Gym is skipped.</>)],
]

const FAQ = () => [
  ['“Je sleutel klopt niet”', L('De link is oud of niet helemaal geplakt. Maak in stap 4 een nieuwe link en plak die opnieuw in het vakje URL.', 'This means your key is wrong: the link is old or was not pasted completely. Make a new link in step 4 and paste it into the URL field again.')],
  ['“Dit lijkt geen Hevy-export”', L(<>Je deelde een ander bestand. Gebruik <b>Export Workouts</b>, niet <b>Export Measurements</b>.</>, <>This means it is not a Hevy export: you shared a different file. Use <b>Export Workouts</b>, not <b>Export Measurements</b>.</>)],
  [L('Geen “Invoer opdracht” bij Kies variabele', 'No “Shortcut Input” under Select Variable'), L('Stap 2 staat nog niet aan.', 'Step 2 is not switched on yet.')],
  [L('Liever zonder opdracht', 'Rather without a shortcut'), L(<>Bewaar de export in Bestanden en upload hem bij <Link to="/account">Account</Link>, of in de app bij Instellingen › Hevy.</>, <>Save the export in Files and upload it under <Link to="/account">Account</Link>, or in the app under Settings › Hevy.</>)],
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
  useTitle(L('Hevy koppelen', 'Link Hevy'))
  useReveal()
  useLine('.timeline')
  return (
    <>
      <header className="page-hero split">
        <div>
          <h1><Words text={L('Hevy koppelen', 'Link Hevy')} /></h1>
          <p className="lead">{L('Eén keer een opdracht maken op je iPhone. Daarna deel je je Hevy-export met die opdracht, en je workouts staan in Gym.', 'Make a shortcut on your iPhone once. After that you share your Hevy export with it, and your workouts are in Gym.')}</p>
          <ul className="chips">
            <li>{L('Gratis versie van Hevy', 'Free version of Hevy')}</li>
            <li>{L('App Opdrachten, staat al op je iPhone', 'Shortcuts app, already on your iPhone')}</li>
            <li>{L('5 minuten', '5 minutes')}</li>
          </ul>
        </div>
        <figure className="phone-wrap">
          <img className="phone-shot" src="/img/opdracht-klaar.webp" width="555" height="955" alt={L('De opdracht Naar Gym met drie blokken: Ontvang uit Deelpaneel, Haal inhoud van URL op, en Toon melding met Inhoud van URL', 'The Naar Gym shortcut with three blocks: Receive from Share Sheet, Get Contents of URL, and Show Notification with Contents of URL')} />
          <figcaption>{L('Zo ziet de opdracht eruit als ze klaar is. Alleen het vakje URL is hier nog leeg.', 'This is the finished shortcut, on a Dutch iPhone. Only the URL field is still empty here.')}</figcaption>
        </figure>
      </header>

      <section className="guide-sec">
        <h2 className="reveal">{L('De opdracht maken', 'Make the shortcut')}</h2>
        <ol className="timeline">
          <span className="timeline-line" aria-hidden="true"><i /></span>
          <li className="reveal">
            <h3>{L('Maak de opdracht', 'Create the shortcut')}</h3>
            <p>{L(<>Open <b>Opdrachten</b> en tik rechtsboven op <b>+</b>. Tik bovenaan op de naam, kies <b>Wijzig naam</b> en typ <b>Naar Gym</b>.</>, <>Open <b>Shortcuts</b> and tap <b>+</b> at the top right. Tap the name at the top, choose <b>Rename</b> and type <b>Naar Gym</b>.</>)}</p>
          </li>
          <li className="reveal">
            <h3>{L('Laat ze bestanden ontvangen', 'Let it receive files')}</h3>
            <p>{L(<>Tik onderaan op <b>ⓘ</b>, zet <b>Toon in deelpaneel</b> aan en tik op <b>Gereed</b>. Bovenaan staat nu <b>Ontvang … uit Deelpaneel</b>.</>, <>Tap <b>ⓘ</b> at the bottom, turn on <b>Show in Share Sheet</b> and tap <b>Done</b>. At the top you now see <b>Receive … from Share Sheet</b>.</>)}</p>
          </li>
          <li className="reveal">
            <h3>{L('Voeg de actie toe', 'Add the action')}</h3>
            <p>{L(<>Typ onderaan bij <b>Zoek taken</b> het woord <b>URL</b> en tik op <b>Haal inhoud van URL op</b>.</>, <>In <b>Search for actions</b> at the bottom, type <b>URL</b> and tap <b>Get Contents of URL</b>.</>)}</p>
          </li>
          <li className="reveal key-step">
            <h3>{L('Plak je link in het vakje URL', 'Paste your link into the URL field')}</h3>
            <p>{L(<>Maak hier je link en tik op <b>Kopieer link</b>. Ga terug naar Opdrachten, tik op het blauwe vakje <b>URL</b> en plak.</>, <>Make your link here and tap <b>Copy link</b>. Go back to Shortcuts, tap the blue <b>URL</b> field and paste.</>)}</p>
            <HevyLink back="/hevy" />
          </li>
          <li className="reveal">
            <h3>{L('Stel de actie in', 'Set up the action')}</h3>
            <p>{L(<>Tik op het pijltje naast <b>op</b> en zet:</>, <>Tap the arrow next to the action and set:</>)}</p>
            <dl className="kv">
              <div><dt>{L('Methode', 'Method')}</dt><dd>POST</dd></div>
              <div><dt>{L('Kopteksten', 'Headers')}</dt><dd>{L('niets', 'nothing')}</dd></div>
              <div><dt>{L('Vraag om hoofdtekst', 'Request Body')}</dt><dd>{L('Bestand', 'File')}</dd></div>
              <div><dt>{L('Bestand', 'File')}</dt><dd>{L(<><b>Kies variabele</b> › <b>Invoer opdracht</b></>, <><b>Select Variable</b> › <b>Shortcut Input</b></>)}</dd></div>
            </dl>
          </li>
          <li className="reveal">
            <h3>{L('Toon het resultaat', 'Show the result')}</h3>
            <p>{L(<>Voeg <b>Toon melding</b> toe. Tik op de tekst erin, wis die en kies de variabele <b>Inhoud van URL</b>. Tik op <b>Gereed</b>.</>, <>Add <b>Show Notification</b>. Tap its text, clear it and choose the variable <b>Contents of URL</b>. Tap <b>Done</b>.</>)}</p>
          </li>
        </ol>
      </section>

      <section className="send">
        <h2 className="reveal">{L('Workouts sturen', 'Sending workouts')}</h2>
        <div className="send-cards">
          {SEND().map(([t, d], i) => (
            <article key={t} className="send-card reveal" style={{ '--d': `${i * 90}ms` }}>
              <span className="how-num">{i + 1}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="faq">
        <h2 className="reveal">{L('Werkt het niet?', 'Not working?')}</h2>
        <div className="faq-list reveal">
          {FAQ().map(([q, a]) => (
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
