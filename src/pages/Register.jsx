import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import AppInput from '../components/AppInput'
import AppButton from '../components/AppButton'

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
    if (!USERNAME_RE.test(name)) {
      setError('Gebruikersnaam: 3 tot 30 tekens, alleen letters, cijfers, _ en .')
      return
    }

    setBusy(true)
    try {
      const data = await signUp({ email: email.trim(), password, username: name })
      // Staat e-mailbevestiging aan, dan is er nog geen sessie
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
        <div className="auth-brand">
          <h1 className="title">Check je mail</h1>
          <p className="muted">Ik stuurde een link naar <strong>{email}</strong>. Klik erop en log daarna in.</p>
        </div>
        <Link to="/login" className="btn btn-secondary">Naar inloggen</Link>
      </div>
    )
  }

  return (
    <div className="auth-screen">
      <div className="auth-brand">
        <h1 className="title">Account maken</h1>
        <p className="muted">Je vrienden vinden je via je gebruikersnaam.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <AppInput label="Gebruikersnaam" id="username" autoComplete="username" autoCapitalize="none"
          value={username} onChange={(e) => setUsername(e.target.value)} required />
        <AppInput label="E-mail" id="email" type="email" autoComplete="email" inputMode="email"
          value={email} onChange={(e) => setEmail(e.target.value)} required />
        <AppInput label="Wachtwoord" id="password" type="password" autoComplete="new-password" minLength={6}
          value={password} onChange={(e) => setPassword(e.target.value)} required />

        {error && <p className="error">{error}</p>}

        <AppButton type="submit" variant="primary" loading={busy}>Registreren</AppButton>
      </form>

      <p className="auth-switch">
        Al een account? <Link to="/login">Inloggen</Link>
      </p>
    </div>
  )
}
