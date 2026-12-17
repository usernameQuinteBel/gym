import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { importHevyFile } from '@gym/shared/hevy'
import HevyLink from '../components/HevyLink'
import { WINDOWS_DOWNLOAD, useTitle } from '../downloads'
import { ArrowIcon, WindowsIcon, useReveal } from '../components/Media'

export default function Account() {
  useTitle('Account')
  useReveal()
  const { profile, user, signOut } = useAuth()
  const fileRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  async function upload(file) {
    if (!file) return
    setBusy(true); setMsg(''); setErr('')
    try { setMsg((await importHevyFile(file)).message) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  const name = profile?.username ?? 'Account'

  return (
    <>
      <header className="acc-head">
        <span className="avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
        <div>
          <h1>{name}</h1>
          <p className="muted">{user?.email}</p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={signOut}>Uitloggen</button>
      </header>

      <div className="acc-grid">
        <section className="acc-card wide reveal">
          <h2>Link voor de opdracht</h2>
          <p className="muted">Voor de opdracht “Naar Gym” op je iPhone. <Link className="text-link" to="/hevy">Zo maak je de opdracht <ArrowIcon /></Link></p>
          <HevyLink />
        </section>

        <section className="acc-card reveal" style={{ '--d': '80ms' }}>
          <h2>Hevy-bestand uploaden</h2>
          <p className="muted">Sleep de export hierheen of kies hem.</p>
          <button type="button" className={'drop' + (drag ? ' over' : '') + (busy ? ' busy' : '')} disabled={busy}
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files?.[0]) }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span>{busy ? 'Bezig met importeren…' : 'workouts.csv'}</span>
          </button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; upload(f) }} />
          {msg && <p className="ok-msg">{msg}</p>}
          {err && <p className="error">{err}</p>}
        </section>

        <section className="acc-card dark reveal" style={{ '--d': '160ms' }}>
          <h2>De app</h2>
          <p>Je workouts bekijk je in de app op je pc.</p>
          <a className="btn btn-big btn-invert" href={WINDOWS_DOWNLOAD}><WindowsIcon /> Download voor Windows</a>
        </section>
      </div>
    </>
  )
}
