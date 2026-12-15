import { useState } from 'react'
import { useAuth } from '@gym/shared/auth'
import { getThemePreference, setThemePreference } from '@gym/shared/theme'
import Segmented from '../components/Segmented'

export default function Settings() {
  const { profile, user, signOut } = useAuth()
  const [theme, setTheme] = useState(getThemePreference)

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <header className="page-head"><h1>Instellingen</h1></header>

      <section className="section">
        <div className="section-head"><h2>Account</h2></div>
        <ul className="rows">
          <li><span className="grow title">Gebruikersnaam</span><span className="value">{profile?.username}</span></li>
          <li><span className="grow title">E-mail</span><span className="value">{user?.email}</span></li>
        </ul>
      </section>

      <section className="section">
        <div className="section-head"><h2>Weergave</h2></div>
        <Segmented label="Thema" value={theme} onChange={(v) => { setTheme(v); setThemePreference(v) }}
          options={[{ value: 'system', label: 'Zoals systeem' }, { value: 'light', label: 'Licht' }, { value: 'dark', label: 'Donker' }]} />
      </section>

      <section className="section">
        <div><button className="btn" onClick={signOut}>Log uit</button></div>
      </section>
    </div>
  )
}
