import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import AppButton from '../components/AppButton'
import ErrorBanner from '../components/Banner'
import { WINDOWS_DOWNLOAD } from '../lib/downloads'

export default function Login() {
  const { session, signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to="/" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signIn({ email: email.trim(), password })
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-head">
        <img src="/icon.svg" alt="" className="auth-logo" />
        <h1 className="large-title">Gym</h1>
        <p className="secondary">Hou je trainingen bij en zie wat je vrienden doen.</p>
      </div>

      <form className="stack-lg" onSubmit={handleSubmit}>
        <div className="group">
          <label className="row">
            <span className="row-label">E-mail</span>
            <input className="row-input left" type="email" autoComplete="email" inputMode="email" placeholder="naam@voorbeeld.be"
              value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="row">
            <span className="row-label">Wachtwoord</span>
            <input className="row-input left" type="password" autoComplete="current-password" placeholder="Verplicht"
              value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
        </div>

        <ErrorBanner>{error}</ErrorBanner>

        <AppButton type="submit" variant="primary" loading={busy}>Log in</AppButton>
      </form>

      <p className="auth-switch">Nog geen account? <Link to="/register">Maak er een</Link></p>
      <p className="auth-switch"><a href={WINDOWS_DOWNLOAD} download>Download de pc-app voor Windows</a></p>
    </div>
  )
}
