import { Link } from 'react-router-dom'
import { WINDOWS_DOWNLOAD } from '../downloads'

const PARTS = [
  ['Home', 'Het 3D-lichaam kleurt per spier volgens het aantal sets van de laatste 7 of 30 dagen. Ernaast staan je kalender, de cijfers van deze week en je laatste workout.'],
  ['Spieren', 'Bijna 40 spieren met hun sets per week. Klik op een spier en je ziet het volume, hoe je kracht de laatste 12 weken veranderde en met welke oefeningen je hem traint.'],
  ['Oefeningen', 'Ongeveer 870 oefeningen met foto’s en uitleg. Je kan ook zoeken op toestel: kies de fly-machine en je ziet zowel de fly voor je borst als de reverse fly voor je achterste schouders.'],
  ['Groei', 'Je kracht per spiergroep, je werksets per week, je records en de oefeningen waarin je het meest vooruitgaat.'],
  ['Schema', 'Kies een split of maak er zelf een. Je verdeelt de dagen over de week, en per dag krijg je voorstellen voor spieren die weinig sets krijgen.'],
  ['Workouts', 'Alles wat je gedaan hebt, per dag, met de sets, de kilo’s en je records.'],
  ['Foto’s', 'Voortgangsfoto’s naast elkaar. De AI-coach schrijft bij elke foto wat goed gaat en wat beter kan, en kijkt daarvoor ook naar je trainingen.'],
  ['Coach', 'Een chat met een AI-coach die je trainingen, je doel en je rep-bereik kent. Vraag bijvoorbeeld waarom je bench niet meer stijgt.'],
  ['Instellingen', 'Licht of donker, een eigen accentkleur, je doel en rep-bereik, je supplementen en de koppeling met Hevy.'],
]

export default function AppInfo() {
  return (
    <article className="page">
      <h1>De app</h1>
      <p className="lead">Gym draait op je pc. Je workouts komen uit Hevy, en de app rekent uit wat ze met elke spier doen.</p>

      <dl className="parts">
        {PARTS.map(([t, d]) => (
          <div key={t}>
            <dt>{t}</dt>
            <dd>{d}</dd>
          </div>
        ))}
      </dl>

      <img className="shot" src="/img/app-oefeningen.webp" loading="lazy" width="1360" height="840" alt="Oefeningenpagina met foto’s per oefening" />

      <h2>Installeren</h2>
      <ol className="steps-plain">
        <li><a href={WINDOWS_DOWNLOAD}>Download de installer</a> (Gym-Windows-setup.exe).</li>
        <li>Open het bestand. Toont Windows een blauw venster “Windows heeft uw pc beschermd”, klik dan op <b>Meer informatie</b> en daarna op <b>Toch uitvoeren</b>. Dat komt omdat de app niet bij Microsoft geregistreerd is.</li>
        <li>Log in met het account dat je op deze site <a href="/registreren">maakt</a>.</li>
        <li><Link to="/hevy">Koppel Hevy</Link> zodat je workouts binnenkomen.</li>
      </ol>
    </article>
  )
}
