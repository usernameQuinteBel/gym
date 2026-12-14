import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import AppInput from '../components/AppInput'
import AppButton from '../components/AppButton'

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
      <div className="auth-brand">
        <img src="/icon.svg" alt="" width="56" height="56" />
        <h1>Gym</h1>
        <p className="muted">Hou je trainingen bij en zie wat je vrienden doen.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <AppInput label="E-mail" id="email" type="email" autoComplete="email" inputMode="email"
          value={email} onChange={(e) => setEmail(e.target.value)} required />
        <AppInput label="Wachtwoord" id="password" type="password" autoComplete="current-password"
          value={password} onChange={(e) => setPassword(e.target.value)} required />

        {error && <p className="error">{error}</p>}

        <AppButton type="submit" loading={busy}>Inloggen</AppButton>
      </form>

      <p className="auth-switch">
        Nog geen account? <Link to="/register">Registreren</Link>
      </p>
    </div>
  )
}
