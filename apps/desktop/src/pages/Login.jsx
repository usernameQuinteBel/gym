import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { Logo } from '../components/Icons'
import { t } from '@gym/shared/i18n'
import LangSwitch from '../components/LangSwitch'

export default function Login() {
  const { session, signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to="/" replace />

  async function submit(e) {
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
    <div className="auth">
      <div className="auth-box">
        <Logo size={40} />
        <LangSwitch />
        <div>
          <h1>{t('Log in')}</h1>
          <p className="muted">{t('Met je account van gym.quintedev.be.')}</p>
        </div>
        <form onSubmit={submit}>
          <label className="field"><span>{t('E-mail')}</span>
            <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="field"><span>{t('Wachtwoord')}</span>
            <input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-primary btn-wide" disabled={busy}>{busy ? t('Bezig…') : t('Log in')}</button>
        </form>
      </div>
    </div>
  )
}
