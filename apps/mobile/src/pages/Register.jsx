import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useTitle } from '../downloads'
import { useAuth } from '@gym/shared/auth'
import AuthShell, { PasswordField } from '../components/AuthShell'
import { Words } from '../components/Motion'

const USERNAME_RE = /^[a-zA-Z0-9_.]{3,30}$/

export default function Register() {
  useTitle('Account maken')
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
    if (!USERNAME_RE.test(name)) return setError('Gebruikersnaam: 3 tot 30 tekens, alleen letters, cijfers, _ en .')
    setBusy(true)
    try { const data = await signUp({ email: email.trim(), password, username: name }); if (!data.session) setCheckMail(true) }
    catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  if (checkMail) {
    return (
      <AuthShell>
        <h1><Words text="Bevestig je e-mail" /></h1>
        <p className="lead">We stuurden een link naar {email}. Klik erop en log daarna in.</p>
        <p><Link to="/inloggen">Naar inloggen</Link></p>
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      <h1><Words text="Account maken" /></h1>
      <p className="lead">Je gebruikt dit account in de app en hier op de site.</p>
      <form className="form" onSubmit={submit}>
        <label>Gebruikersnaam<input autoComplete="username" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} required /></label>
        <label>E-mail<input type="email" autoComplete="email" inputMode="email" placeholder="naam@voorbeeld.be" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <PasswordField label="Wachtwoord" autoComplete="new-password" minLength={6} placeholder="Minstens 6 tekens" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn btn-primary btn-big" disabled={busy}>{busy ? 'Bezig…' : 'Account maken'}</button>
      </form>
      <p className="auth-alt">Al een account? <Link to={`/inloggen?terug=${back}`}>Log in</Link>.</p>
    </AuthShell>
  )
}
