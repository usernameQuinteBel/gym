import { useState } from 'react'
import { AppVideo } from './Media'

// Formulier links, de app in beweging rechts
export default function AuthShell({ children }) {
  return (
    <div className="auth">
      <article className="auth-card">{children}</article>
      <div className="auth-side" aria-hidden="true">
        <div className="auth-glow" />
        <AppVideo src="/media/tour.mp4" poster="/media/tour.webp" label="Gym in gebruik" />
      </div>
    </div>
  )
}

// Wachtwoordveld met tonen/verbergen
export function PasswordField({ label, ...props }) {
  const [show, setShow] = useState(false)
  return (
    <label>{label}
      <span className="pw">
        <input type={show ? 'text' : 'password'} {...props} />
        <button type="button" className="pw-toggle" onClick={() => setShow(!show)} aria-label={show ? 'Wachtwoord verbergen' : 'Wachtwoord tonen'}>{show ? 'Verberg' : 'Toon'}</button>
      </span>
    </label>
  )
}
