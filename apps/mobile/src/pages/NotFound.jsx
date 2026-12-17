import { Link } from 'react-router-dom'
import { useTitle } from '../downloads'
import { ArrowIcon } from '../components/Media'
import { L } from '@gym/shared/i18n'

export default function NotFound() {
  useTitle(L('Niet gevonden', 'Not found'))
  return (
    <section className="lost">
      <span className="lost-code" aria-hidden="true">404</span>
      <h1>{L('Deze pagina bestaat niet', 'This page does not exist')}</h1>
      <p className="lead">{L('De link is oud of er zit een typfout in.', 'The link is old or has a typo in it.')}</p>
      <div className="actions">
        <Link className="btn btn-primary btn-big" to="/">{L('Naar de start', 'Go home')}</Link>
        <Link className="btn btn-ghost btn-big" to="/app">{L('Wat de app doet', 'What the app does')} <ArrowIcon /></Link>
      </div>
    </section>
  )
}
