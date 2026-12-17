import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useTitle } from '../downloads'
import { useAuth } from '@gym/shared/auth'
import AuthShell, { PasswordField } from '../components/AuthShell'
import { Words } from '../components/Motion'
import { L } from '@gym/shared/i18n'

const USERNAME_RE = /^[a-zA-Z0-9_.]{3,30}$/

export default function Register() {
  useTitle(L('Account maken', 'Create account'))
  const { session, signUp } = useAuth()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [params] = useSearchParams()
  const back = /^\/[a-z]+$/.test(params.get('terug') ?? '') ? params.get('terug') : '/account'
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [checkMail, setCheckMail] = useState(false)

  if (session) return <Navigate to={back} replace />

  async function submit(e) {
    e.preventDefault()
    setError('')
    const name = username.trim()
    if (!USERNAME_RE.test(name)) return setError(L('Gebruikersnaam: 3 tot 30 tekens, alleen letters, cijfers, _ en .', 'Username: 3 to 30 characters, only letters, digits, _ and .'))
    setBusy(true)
    try { const data = await signUp({ email: email.trim(), password, username: name }); if (!data.session) setCheckMail(true) }
    catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  if (checkMail) {
    return (
      <AuthShell>
        <h1><Words text={L('Bevestig je e-mail', 'Confirm your email')} /></h1>
        <p className="lead">{L(`We stuurden een link naar ${email}. Klik erop en log daarna in.`, `We sent a link to ${email}. Click it and then sign in.`)}</p>
        <p><Link to="/inloggen">{L('Naar inloggen', 'Go to sign in')}</Link></p>
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      <h1><Words text={L('Account maken', 'Create account')} /></h1>
      <p className="lead">{L('Je gebruikt dit account in de app en hier op de site.', 'You use this account in the app and here on the site.')}</p>
      <form className="form" onSubmit={submit}>
        <label>{L('Gebruikersnaam', 'Username')}<input autoComplete="username" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} required /></label>
        <label>{L('E-mail', 'Email')}<input type="email" autoComplete="email" inputMode="email" placeholder={L('naam@voorbeeld.be', 'name@example.com')} value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <PasswordField label={L('Wachtwoord', 'Password')} autoComplete="new-password" minLength={6} placeholder={L('Minstens 6 tekens', 'At least 6 characters')} value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn btn-primary btn-big" disabled={busy}>{busy ? L('Bezig…', 'Working…') : L('Account maken', 'Create account')}</button>
      </form>
      <p className="auth-alt">{L('Al een account?', 'Already have an account?')} <Link to={`/inloggen?terug=${back}`}>{L('Log in', 'Sign in')}</Link>.</p>
    </AuthShell>
  )
}
