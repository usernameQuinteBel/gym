import { Link } from 'react-router-dom'
import { useTitle } from '../downloads'
import { ArrowIcon } from '../components/Media'

export default function NotFound() {
  useTitle('Niet gevonden')
  return (
    <section className="lost">
      <span className="lost-code" aria-hidden="true">404</span>
      <h1>Deze pagina bestaat niet</h1>
      <p className="lead">De link is oud of er zit een typfout in.</p>
      <div className="actions">
        <Link className="btn btn-primary btn-big" to="/">Naar de start</Link>
        <Link className="btn btn-ghost btn-big" to="/app">Wat de app doet <ArrowIcon /></Link>
      </div>
    </section>
  )
}
