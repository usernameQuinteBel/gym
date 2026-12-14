import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Home() {
  const { profile } = useAuth()

  return (
    <>
      <header className="page-header">
        <h1>Hey {profile?.display_name ?? profile?.username ?? ''} 👋</h1>
      </header>

      <section className="card">
        <h2>Snel starten</h2>
        <p className="muted">Start een lege workout of kies een routine.</p>
        <Link to="/workouts" className="btn btn-primary">Workout starten</Link>
      </section>

      <section className="card">
        <h2>Feed</h2>
        <p className="muted">Hier komen de workouts van je vrienden.</p>
      </section>
    </>
  )
}
