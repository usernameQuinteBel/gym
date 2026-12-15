import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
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
          <h1 className="large-title">Check je mail</h1>
          <p className="secondary">Ik stuurde een link naar <strong>{email}</strong>. Klik erop en log daarna in.</p>
        </div>
        <Link to="/login" className="btn btn-primary">Naar inloggen</Link>
      </div>
    )
  }

  return (
    <div className="auth-screen">
      <div className="auth-head">
        <h1 className="large-title">Account maken</h1>
        <p className="secondary">Je vrienden vinden je via je gebruikersnaam.</p>
      </div>

      <form className="stack-lg" onSubmit={handleSubmit}>
        <div className="group-block">
          <div className="group">
            <label className="row">
              <span className="row-label">Gebruiker</span>
              <input className="row-input left" autoComplete="username" autoCapitalize="none" placeholder="bv. quinte"
                value={username} onChange={(e) => setUsername(e.target.value)} required />
            </label>
            <label className="row">
              <span className="row-label">E-mail</span>
              <input className="row-input left" type="email" autoComplete="email" inputMode="email" placeholder="naam@voorbeeld.be"
                value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label className="row">
              <span className="row-label">Wachtwoord</span>
              <input className="row-input left" type="password" autoComplete="new-password" minLength={6} placeholder="Minstens 6 tekens"
                value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
          </div>
          <p className="group-footer">Letters, cijfers, _ en . zijn toegelaten in je gebruikersnaam.</p>
        </div>

        <ErrorBanner>{error}</ErrorBanner>

        <AppButton type="submit" variant="primary" loading={busy}>Maak account</AppButton>
      </form>

      <p className="auth-switch">Al een account? <Link to="/login">Log in</Link></p>
    </div>
  )
}
