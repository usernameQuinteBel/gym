import { Link } from 'react-router-dom'
import { WINDOWS_DOWNLOAD } from '../downloads'

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h1>Zie wat je training met je spieren doet</h1>
          <p className="lead">
            Gym is een app voor Windows. Je logt je workouts in Hevy op je gsm, en Gym toont op een 3D-lichaam
            welke spieren je deze week genoeg traint en welke je vergeet.
          </p>
          <div className="actions">
            <a className="btn btn-primary" href={WINDOWS_DOWNLOAD}>Download voor Windows</a>
            <Link className="btn" to="/app">Hoe de app werkt</Link>
          </div>
          <p className="note">Voor Windows 10 en 11. Gratis.</p>
        </div>
        <img className="shot" src="/img/app-home.webp" width="1360" height="840" alt="Startscherm van Gym met het 3D-lichaam, een kalender en de workouts van deze week" />
      </section>

      <section className="rows">
        <div className="row">
          <div>
            <h2>Per spier, niet per spiergroep</h2>
            <p>Je ziet niet alleen “borst” of “rug”, maar bijvoorbeeld de bovenste borst, de zijkant van je schouder en je onderrug apart. Zo zie je dat je wel veel roeit maar je achterste schouders bijna niets doen.</p>
          </div>
          <img className="shot" src="/img/app-spieren.webp" loading="lazy" width="1360" height="840" alt="Spierenpagina met sets per week voor elke spier" />
        </div>
        <div className="row">
          <div>
            <h2>Een schema dat je zwakke punten kent</h2>
            <p>Kies een split, zoals push, pull en legs, en zet de dagen in je week. Gym stelt per dag oefeningen voor die de spieren trainen die achterblijven, en telt hoeveel werksets elke spiergroep krijgt.</p>
          </div>
          <img className="shot" src="/img/app-schema.webp" loading="lazy" width="1360" height="840" alt="Schemapagina met een push-pull-legs-week" />
        </div>
        <div className="row">
          <div>
            <h2>Je logt gewoon in Hevy</h2>
            <p>Gym heeft geen eigen logscherm. Je blijft Hevy gebruiken in de gym, en met één tik in het deelmenu van je iPhone komen je workouts in Gym.</p>
            <p><Link to="/hevy">Zo koppel je Hevy</Link></p>
          </div>
          <img className="shot" src="/img/app-groei.webp" loading="lazy" width="1360" height="840" alt="Groeipagina met kracht en volume over de weken" />
        </div>
      </section>
    </>
  )
}
