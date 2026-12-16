import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'

export default function Login() {
  const { session, signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [params] = useSearchParams()
  const back = /^\/[a-z]+$/.test(params.get('terug') ?? '') ? params.get('terug') : '/account'
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to={back} replace />

  async function submit(e) {
    e.preventDefault()
    setError(''); setBusy(true)
    try { await signIn({ email: email.trim(), password }); navigate(back, { replace: true }) }
    catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  return (
    <article className="page narrow">
      <h1>Inloggen</h1>
      <p className="lead">Met hetzelfde account als in de app.</p>
      <form className="form" onSubmit={submit}>
        <label>E-mail<input type="email" autoComplete="email" inputMode="email" placeholder="naam@voorbeeld.be" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Wachtwoord<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Bezig…' : 'Inloggen'}</button>
      </form>
      <p>Nog geen account? <Link to={`/registreren?terug=${back}`}>Maak er een</Link>.</p>
    </article>
  )
}
