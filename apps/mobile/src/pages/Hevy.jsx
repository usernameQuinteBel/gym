import { Link } from 'react-router-dom'
import HevyLink from '../components/HevyLink'

export default function Hevy() {
  return (
    <article className="page">
      <h1>Hevy koppelen</h1>
      <p className="lead">
        Je maakt één keer een opdracht op je iPhone. Daarna stuur je je workouts naar Gym met de deelknop in Hevy:
        Hevy maakt een bestand, de opdracht stuurt het door, en je krijgt een melding met hoeveel workouts er binnen zijn.
      </p>
      <p>Je hebt de gratis versie van Hevy genoeg. De app Opdrachten staat standaard op je iPhone. Dit duurt ongeveer vijf minuten.</p>

      <ol className="guide">
        <li>
          <h2>Maak je persoonlijke link</h2>
          <p>Doe dit op je iPhone, dan kan je de link meteen plakken.</p>
          <HevyLink />
        </li>
        <li>
          <h2>Maak een nieuwe opdracht</h2>
          <p>Open de app <b>Opdrachten</b> en tik rechtsboven op <b>+</b>. Tik bovenaan op de naam, kies <b>Wijzig naam</b> en typ <b>Naar Gym</b>.</p>
        </li>
        <li>
          <h2>Zet hem in het deelmenu</h2>
          <p>Tik onderaan op <b>ⓘ</b> en zet de schakelaar aan die de opdracht in het deelmenu toont (<b>Toon in deelpaneel</b>). Tik op <b>Gereed</b>.</p>
          <p className="note">Doe dit eerst. Anders kan je in stap 5 de invoer van de opdracht niet kiezen.</p>
        </li>
        <li>
          <h2>Voeg je link toe</h2>
          <p>Typ onderaan bij <b>Zoek taken</b> het woord <b>URL</b> en kies <b>Haal inhoud van URL op</b>. Tik in die actie op het blauwe woord <b>URL</b> en plak je link.</p>
        </li>
        <li>
          <h2>Stel de actie in</h2>
          <p>Tik op het pijltje naast <b>op</b>. Je ziet dan dit scherm:</p>
          <img className="phone" src="/img/opdracht-url.webp" width="545" height="480" alt="De actie Haal inhoud van URL op, opengeklapt met Methode, Kopteksten, Vraag om hoofdtekst en Bestand" />
          <table className="settings">
            <tbody>
              <tr><th>Methode</th><td>POST</td></tr>
              <tr><th>Kopteksten</th><td>leeg laten</td></tr>
              <tr><th>Vraag om hoofdtekst</th><td>Bestand</td></tr>
              <tr><th>Bestand</th><td>tik op <b>Kies variabele</b> en kies <b>Opdrachtinvoer</b></td></tr>
            </tbody>
          </table>
        </li>
        <li>
          <h2>Toon het resultaat</h2>
          <p>Zoek de actie <b>Toon melding</b> en voeg ze toe onder de vorige. Tik in die actie op de tekst, wis die en kies de variabele <b>Inhoud van URL</b>. Tik rechtsboven op <b>Gereed</b>.</p>
        </li>
      </ol>

      <h2>Workouts sturen</h2>
      <ol className="steps-plain">
        <li>Open Hevy en ga naar <b>Profiel</b>, tik op het tandwiel en kies <b>Export &amp; Import Data</b> en dan <b>Export Workouts</b>.</li>
        <li>In het deelmenu tik je op <b>Naar Gym</b>. Zie je hem niet, veeg dan door de rij met acties of tik op <b>Wijzig acties</b> om hem toe te voegen.</li>
        <li>Na een paar seconden krijg je een melding, bijvoorbeeld “12 workouts geïmporteerd”. De volgende keer worden workouts die al in Gym staan overgeslagen.</li>
      </ol>

      <h2>Werkt het niet?</h2>
      <dl className="parts">
        <div><dt>“Je sleutel klopt niet”</dt><dd>Je link is oud of niet helemaal geplakt. Maak in stap 1 een nieuwe link en vervang de URL in de opdracht.</dd></div>
        <div><dt>“Dit lijkt geen Hevy-export”</dt><dd>Je deelde een ander bestand. Gebruik <b>Export Workouts</b>, niet <b>Export Measurements</b>.</dd></div>
        <div><dt>Je ziet “Kies variabele” maar geen Opdrachtinvoer</dt><dd>Stap 3 staat nog niet aan.</dd></div>
        <div><dt>Liever zonder opdracht</dt><dd>Bewaar de export in Bestanden en upload hem bij <Link to="/account">Account</Link>, of in de app bij Instellingen › Hevy.</dd></div>
      </dl>
    </article>
  )
}
