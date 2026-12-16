import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { importHevyFile } from '@gym/shared/hevy'
import HevyLink from '../components/HevyLink'
import { WINDOWS_DOWNLOAD } from '../downloads'

export default function Account() {
  const { profile, user, signOut } = useAuth()
  const fileRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  async function pick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true); setMsg(''); setErr('')
    try { setMsg((await importHevyFile(file)).message) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }

  return (
    <article className="page">
      <h1>{profile?.username ?? 'Account'}</h1>
      <p className="lead">{user?.email}</p>

      <h2>Link voor de opdracht</h2>
      <p>Voor de opdracht “Naar Gym” op je iPhone. <Link to="/hevy">Zo maak je de opdracht</Link>.</p>
      <HevyLink />

      <h2>Hevy-bestand uploaden</h2>
      <p>Heb je de export als bestand, bijvoorbeeld in Bestanden of op je pc? Upload het hier.</p>
      <div className="actions">
        <button type="button" className="btn" disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? 'Bezig met importeren…' : 'Kies bestand'}</button>
        <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={pick} />
      </div>
      {msg && <p>{msg}</p>}
      {err && <p className="error">{err}</p>}

      <h2>De app</h2>
      <p>Je workouts bekijk je in de app op je pc. <a href={WINDOWS_DOWNLOAD}>Download voor Windows</a>.</p>

      <div className="actions spaced">
        <button type="button" className="btn" onClick={signOut}>Uitloggen</button>
      </div>
    </article>
  )
}
