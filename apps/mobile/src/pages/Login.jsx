import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useTitle } from '../downloads'
import { useAuth } from '@gym/shared/auth'
import AuthShell, { PasswordField } from '../components/AuthShell'
import { Words } from '../components/Motion'
import { L } from '@gym/shared/i18n'

export default function Login() {
  useTitle(L('Inloggen', 'Sign in'))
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
      <h1><Words text={L('Inloggen', 'Sign in')} /></h1>
      <p className="lead">{L('Met hetzelfde account als in de app.', 'With the same account as in the app.')}</p>
      <form className="form" onSubmit={submit}>
        <label>{L('E-mail', 'Email')}<input type="email" autoComplete="email" inputMode="email" placeholder={L('naam@voorbeeld.be', 'name@example.com')} value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <PasswordField label={L('Wachtwoord', 'Password')} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn btn-primary btn-big" disabled={busy}>{busy ? L('Bezig…', 'Working…') : L('Inloggen', 'Sign in')}</button>
      </form>
      <p className="auth-alt">{L('Nog geen account?', 'No account yet?')} <Link to={`/registreren?terug=${back}`}>{L('Maak er een', 'Create one')}</Link>.</p>
    </AuthShell>
  )
}
