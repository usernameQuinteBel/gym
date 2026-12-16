import { Link } from 'react-router-dom'
import HevyLink from '../components/HevyLink'

export default function Hevy() {
  return (
    <article className="page">
      <h1>Hevy koppelen</h1>
      <p className="lead">
        Je maakt één keer een opdracht op je iPhone. Daarna deel je je Hevy-export met die opdracht,
        en je workouts staan in Gym.
      </p>
      <p>Doe alles op je iPhone. Je hebt de gratis versie van Hevy genoeg, en de app Opdrachten staat standaard op je iPhone.</p>

      <h2>Zo ziet de opdracht eruit als ze klaar is</h2>
      <img className="phone" src="/img/opdracht-klaar.webp" width="555" height="955" alt="De opdracht Naar Gym met drie blokken: Ontvang uit Deelpaneel, Haal inhoud van URL op, en Toon melding met Inhoud van URL" />
      <p>Drie blokken. Alleen het vakje <b>URL</b> is hier nog leeg: daar komt jouw link (stap 4). Hieronder staat per blok wat je moet doen.</p>

      <ol className="guide">
        <li>
          <h2>Maak de opdracht</h2>
          <p>Open de app <b>Opdrachten</b> en tik rechtsboven op <b>+</b>. Tik bovenaan op de naam, kies <b>Wijzig naam</b> en typ <b>Naar Gym</b>.</p>
        </li>
        <li>
          <h2>Laat ze bestanden ontvangen</h2>
          <p>Tik onderaan op <b>ⓘ</b> en zet <b>Toon in deelpaneel</b> aan. Tik op <b>Gereed</b>. Bovenaan je opdracht staat nu het blok <b>Ontvang … uit Deelpaneel</b>.</p>
        </li>
        <li>
          <h2>Voeg de actie toe</h2>
          <p>Typ onderaan bij <b>Zoek taken</b> het woord <b>URL</b> en tik op <b>Haal inhoud van URL op</b>.</p>
        </li>
        <li>
          <h2>Plak je link in het vakje URL</h2>
          <p>Maak hier je link en tik op <b>Kopieer link</b>. Ga terug naar Opdrachten, tik in de actie op het blauwe vakje <b>URL</b> en plak.</p>
          <HevyLink back="/hevy" />
          <p className="note">Je sleutel zit in de link. Bij <b>Kopteksten</b> vul je niets in.</p>
        </li>
        <li>
          <h2>Stel de actie in</h2>
          <p>Tik op het pijltje naast <b>op</b> en zet:</p>
          <table className="settings">
            <tbody>
              <tr><th>Methode</th><td>POST</td></tr>
              <tr><th>Kopteksten</th><td>niets</td></tr>
              <tr><th>Vraag om hoofdtekst</th><td>Bestand</td></tr>
              <tr><th>Bestand</th><td>tik op <b>Kies variabele</b> en kies <b>Invoer opdracht</b></td></tr>
            </tbody>
          </table>
        </li>
        <li>
          <h2>Toon het resultaat</h2>
          <p>Zoek de actie <b>Toon melding</b> en tik erop. Tik in die actie op de tekst, wis die, en kies onderaan de variabele <b>Inhoud van URL</b>. Tik op <b>Gereed</b>.</p>
        </li>
      </ol>

      <h2>Workouts sturen</h2>
      <ol className="steps-plain">
        <li>Open Hevy, ga naar <b>Profiel</b>, tik op het tandwiel, kies <b>Export &amp; Import Data</b> en dan <b>Export Workouts</b>.</li>
        <li>In het deelmenu tik je op <b>Naar Gym</b>. Zie je hem niet, veeg dan door de rij met acties of tik op <b>Wijzig acties</b> om hem toe te voegen.</li>
        <li>Na een paar seconden krijg je een melding, bijvoorbeeld “12 workouts geïmporteerd”. De volgende keer worden workouts die al in Gym staan overgeslagen.</li>
      </ol>

      <h2>Werkt het niet?</h2>
      <dl className="parts">
        <div><dt>“Je sleutel klopt niet”</dt><dd>De link is oud of niet helemaal geplakt. Maak in stap 4 een nieuwe link en plak die opnieuw in het vakje URL.</dd></div>
        <div><dt>“Dit lijkt geen Hevy-export”</dt><dd>Je deelde een ander bestand. Gebruik <b>Export Workouts</b>, niet <b>Export Measurements</b>.</dd></div>
        <div><dt>Geen “Invoer opdracht” bij Kies variabele</dt><dd>Stap 2 staat nog niet aan.</dd></div>
        <div><dt>Liever zonder opdracht</dt><dd>Bewaar de export in Bestanden en upload hem bij <Link to="/account">Account</Link>, of in de app bij Instellingen › Hevy.</dd></div>
      </dl>
    </article>
  )
}
