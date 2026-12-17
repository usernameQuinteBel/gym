import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useTitle } from '../downloads'
import { useAuth } from '@gym/shared/auth'
import AuthShell, { PasswordField } from '../components/AuthShell'
import { Words } from '../components/Motion'

export default function Login() {
  useTitle('Inloggen')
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
    <AuthShell>
      <h1><Words text="Inloggen" /></h1>
      <p className="lead">Met hetzelfde account als in de app.</p>
      <form className="form" onSubmit={submit}>
        <label>E-mail<input type="email" autoComplete="email" inputMode="email" placeholder="naam@voorbeeld.be" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <PasswordField label="Wachtwoord" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn btn-primary btn-big" disabled={busy}>{busy ? 'Bezig…' : 'Inloggen'}</button>
      </form>
      <p className="auth-alt">Nog geen account? <Link to={`/registreren?terug=${back}`}>Maak er een</Link>.</p>
    </AuthShell>
  )
}
