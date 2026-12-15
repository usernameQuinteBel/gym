import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import AppButton from '../components/AppButton'
import ErrorBanner from '../components/Banner'
import DownloadCard from '../components/DownloadCard'

export default function Login() {
  const { session, signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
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
        <h1 className="auth-title">Log in</h1>
        <p className="secondary">Je trainingen, je schema en je vrienden op één plek.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="field-block">
          <span>E-mail</span>
          <input type="email" autoComplete="email" inputMode="email" placeholder="naam@voorbeeld.be"
            value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field-block">
          <span>Wachtwoord</span>
          <span className="field-wrap">
            <input type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Wachtwoord"
              value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="button" className="field-toggle" onClick={() => setShow((s) => !s)}>{show ? 'Verberg' : 'Toon'}</button>
          </span>
        </label>

        <ErrorBanner>{error}</ErrorBanner>

        <AppButton type="submit" variant="primary" loading={busy}>Log in</AppButton>
        <div className="or-line"><span>of</span></div>
        <Link to="/register" className="btn btn-secondary">Maak een account</Link>
      </form>

      <div className="auth-foot"><DownloadCard /></div>
    </div>
  )
}
