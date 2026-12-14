import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Home() {
  const { profile } = useAuth()
  const name = profile?.display_name ?? profile?.username ?? ''

  return (
    <>
      <header className="page-header">
        <h1 className="title">Hallo, {name}</h1>
        <p className="muted">Nog geen workouts gelogd.</p>
      </header>

      <Link to="/workouts" className="btn btn-primary">Workout starten</Link>

      <section className="section">
        <h2>Vrienden</h2>
        <p className="muted">Als je vrienden een workout afronden, zie je die hier.</p>
      </section>
    </>
  )
}
