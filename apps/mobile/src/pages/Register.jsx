import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import AppButton from '../components/AppButton'
import ErrorBanner from '../components/Banner'

const USERNAME_RE = /^[a-zA-Z0-9_.]{3,30}$/

export default function Register() {
  const { session, signUp } = useAuth()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [checkMail, setCheckMail] = useState(false)

  if (session) return <Navigate to="/" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const name = username.trim()
    if (!USERNAME_RE.test(name)) return setError('Gebruikersnaam: 3 tot 30 tekens, alleen letters, cijfers, _ en .')
    setBusy(true)
    try {
      const data = await signUp({ email: email.trim(), password, username: name })
      if (!data.session) setCheckMail(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (checkMail) {
    return (
      <div className="auth-screen">
        <div className="auth-head">
          <h1 className="auth-title">Check je mail</h1>
          <p className="secondary">Ik stuurde een link naar <strong>{email}</strong>. Klik erop en log daarna in.</p>
        </div>
        <Link to="/login" className="btn btn-primary">Naar inloggen</Link>
      </div>
    )
  }

  return (
    <div className="auth-screen">
      <div className="auth-head">
        <h1 className="auth-title">Account maken</h1>
        <p className="secondary">Je vrienden vinden je via je gebruikersnaam.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="field-block">
          <span>Gebruikersnaam</span>
          <input autoComplete="username" autoCapitalize="none" placeholder="bv. quinte"
            value={username} onChange={(e) => setUsername(e.target.value)} required />
          <small>Letters, cijfers, _ en . zijn toegelaten.</small>
        </label>
        <label className="field-block">
          <span>E-mail</span>
          <input type="email" autoComplete="email" inputMode="email" placeholder="naam@voorbeeld.be"
            value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field-block">
          <span>Wachtwoord</span>
          <input type="password" autoComplete="new-password" minLength={6} placeholder="Minstens 6 tekens"
            value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>

        <ErrorBanner>{error}</ErrorBanner>

        <AppButton type="submit" variant="primary" loading={busy}>Maak account</AppButton>
      </form>

      <p className="auth-switch">Al een account? <Link to="/login">Log in</Link></p>
    </div>
  )
}
