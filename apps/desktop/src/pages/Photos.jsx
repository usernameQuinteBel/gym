import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { localDay } from '@gym/shared'
import {
  assessPhoto, buildSnapshot, coachContext, createProgressPhoto, deleteProgressPhoto, listProgressPhotos,
  progressPhotoUrl, snapshotRows, updateProgressPhoto, uploadProgressPhoto,
} from '@gym/shared/coach'
import { fmt, useTraining } from '../lib'
import { ChevronLeftIcon } from '../components/Icons'

const longDate = new Intl.DateTimeFormat('nl-BE', { day: 'numeric', month: 'long', year: 'numeric' })
const asDate = (day) => new Date(`${day}T12:00:00`)

export default function Photos() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const { sessions } = useTraining(365)
  const [photos, setPhotos] = useState(null)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState(null) // nieuwe foto: { file, preview, taken_on, note, good, improve }
  const [openId, setOpenId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [assessing, setAssessing] = useState(null) // id van foto die beoordeeld wordt
  const fileRef = useRef(null)

  useEffect(() => {
    listProgressPhotos(user.id).then(setPhotos).catch((e) => setError(e.message))
  }, [user.id])

  const pick = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setDraft({ file, preview: URL.createObjectURL(file), taken_on: localDay(), note: '', otherDate: false })
  }

  // Gemini beoordeelt de foto; resultaat komt in goede punten en werkpunten
  const assess = async (photo, list = photos) => {
    setAssessing(photo.id)
    setError('')
    try {
      const prev = (list ?? []).filter((p) => p.id !== photo.id && p.taken_on <= photo.taken_on && (p.good || p.improve))[0]
      const res = await assessPhoto({
        imagePath: photo.image_path,
        note: photo.note ?? '',
        context: sessions ? coachContext(sessions, profile) : '',
        previous: prev ? { good: prev.good, improve: prev.improve, date: prev.taken_on } : null,
      })
      const fields = { good: res.good || null, improve: res.improve || null }
      await updateProgressPhoto(photo.id, fields)
      setPhotos((ps) => ps.map((p) => (p.id === photo.id ? { ...p, ...fields } : p)))
    } catch (e) {
      setError(`Beoordeling mislukt: ${e.message}`)
    } finally {
      setAssessing(null)
    }
  }

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      const path = await uploadProgressPhoto(user.id, draft.file)
      const snapshot = sessions ? buildSnapshot(sessions, profile, asDate(draft.taken_on)) : {}
      const row = await createProgressPhoto(user.id, { taken_on: draft.taken_on, image_path: path, snapshot, note: draft.note.trim() || null })
      const next = [row, ...photos].sort((a, b) => b.taken_on.localeCompare(a.taken_on))
      setPhotos(next)
      URL.revokeObjectURL(draft.preview)
      setDraft(null)
      setOpenId(row.id)
      assess(row, next)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const open = photos?.find((p) => p.id === openId)
  if (open) {
    return (
      <PhotoDetail
        photo={open}
        assessing={assessing === open.id}
        error={error}
        onAssess={() => assess(open)}
        onBack={() => setOpenId(null)}
        onChange={(fields) => setPhotos((list) => list.map((p) => (p.id === open.id ? { ...p, ...fields } : p)))}
        onDelete={async () => {
          await deleteProgressPhoto(open)
          setPhotos((list) => list.filter((p) => p.id !== open.id))
          setOpenId(null)
        }}
        onAsk={() => navigate('/coach', { state: { photo: open } })}
      />
    )
  }

  return (
    <div className="page" style={{ maxWidth: 1280 }}>
      <header className="page-head page-head-row">
        <h1>Foto's</h1>
        <button type="button" className="btn btn-primary" onClick={() => fileRef.current?.click()} disabled={!!draft}>Foto toevoegen</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
      </header>

      {error && <p className="error">{error}</p>}

      {draft && (
        <section className="photo-new">
          <img src={draft.preview} alt="" />
          <div className="photo-fields">
            <div className="field">
              <span>Datum</span>
              {draft.otherDate
                ? <input type="date" className="input" value={draft.taken_on} max={localDay()} onChange={(e) => setDraft({ ...draft, taken_on: e.target.value || localDay() })} />
                : <p className="date-line">Vandaag <button type="button" className="link-btn" onClick={() => setDraft({ ...draft, otherDate: true })}>Andere datum</button></p>}
            </div>
            <label className="field"><span>Notitie</span>
              <textarea className="input" rows={3} maxLength={1000} value={draft.note} placeholder="Optioneel, bv. wat je vandaag getraind hebt"
                onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
            </label>
            <div className="head-actions">
              <button type="button" className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'Uploaden…' : 'Opslaan en beoordelen'}</button>
              <button type="button" className="btn btn-plain" onClick={() => { URL.revokeObjectURL(draft.preview); setDraft(null) }}>Annuleren</button>
            </div>
          </div>
        </section>
      )}

      {!photos && !error && <div className="loading"><div className="spinner" /></div>}
      {photos && !photos.length && !draft && <p className="empty">Nog geen foto's.</p>}
      {!!photos?.length && (
        <div className="photo-grid">
          {photos.map((p) => (
            <button key={p.id} type="button" className="photo-card" onClick={() => setOpenId(p.id)}>
              <SignedImg path={p.image_path} />
              <span className="photo-date">{longDate.format(asDate(p.taken_on))}</span>
              {p.snapshot?.workoutsPerWeek != null && <span className="muted">{fmt(p.snapshot.workoutsPerWeek, 1)} workouts per week</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function PhotoDetail({ photo, assessing, error: outerError, onAssess, onBack, onChange, onDelete, onAsk }) {
  const [fields, setFields] = useState({ note: photo.note ?? '', good: photo.good ?? '', improve: photo.improve ?? '' })
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    setFields({ note: photo.note ?? '', good: photo.good ?? '', improve: photo.improve ?? '' })
  }, [photo.note, photo.good, photo.improve])
  const snap = photo.snapshot ?? {}
  const rows = snapshotRows(snap)
  const max = Math.max(1, ...rows.map((r) => r.sets))

  const saveField = async (key) => {
    const value = fields[key].trim() || null
    if (value === (photo[key] ?? null)) return
    try {
      await updateProgressPhoto(photo.id, { [key]: value })
      onChange({ [key]: value })
    } catch (e) { setError(e.message) }
  }

  return (
    <div className="page" style={{ maxWidth: 1280 }}>
      <button type="button" className="back" onClick={onBack}><ChevronLeftIcon /> Foto's</button>
      <header className="page-head page-head-row">
        <h1>{longDate.format(asDate(photo.taken_on))}</h1>
        <div className="head-actions">
          <button type="button" className="btn" onClick={onAssess} disabled={assessing}>{assessing ? 'Beoordelen…' : 'Opnieuw beoordelen'}</button>
          <button type="button" className="btn btn-primary" onClick={onAsk}>Vraag de coach</button>
          {confirm
            ? <button type="button" className="btn btn-danger" onClick={onDelete}>Zeker verwijderen</button>
            : <button type="button" className="btn btn-plain" onClick={() => setConfirm(true)}>Verwijderen</button>}
        </div>
      </header>
      {(error || outerError) && <p className="error">{error || outerError}</p>}

      <div className="photo-detail">
        <SignedImg path={photo.image_path} className="photo-large" />
        <div className="photo-side">
          {[['good', 'Goede punten', 5], ['improve', 'Werkpunten', 5], ['note', 'Notitie', 2]].map(([key, label, rows]) => (
            <label key={key} className="field"><span>{label}</span>
              {assessing && key !== 'note'
                ? <div className="input skeleton" style={{ height: rows * 22 }} />
                : <textarea className="input" rows={rows} maxLength={1000} value={fields[key]} placeholder={key === 'note' ? 'Optioneel' : ''}
                    onChange={(e) => setFields({ ...fields, [key]: e.target.value })} onBlur={() => saveField(key)} />}
            </label>
          ))}

          <section className="section">
            <div className="section-head"><h2>Stand van zaken</h2></div>
            <dl className="snap-facts">
              <div><dt>Doel</dt><dd>{snap.goal ?? '—'}{snap.reps ? `, ${snap.reps[0]}–${snap.reps[1]} reps` : ''}</dd></div>
              <div><dt>Workouts per week</dt><dd>{fmt(snap.workoutsPerWeek, 1)}</dd></div>
            </dl>
            <div className="snap-sets">
              {rows.map((r) => (
                <div key={r.id} className="snap-row">
                  <span>{r.name}</span>
                  <span className="meter"><i style={{ width: `${(r.sets / max) * 100}%` }} /></span>
                  <span className="val">{fmt(r.sets, 1)}</span>
                </div>
              ))}
            </div>
            {!!snap.lifts?.length && (
              <table className="table" style={{ marginTop: 16 }}>
                <thead><tr><th>Beste sets</th><th className="right">Set</th><th className="right">1RM</th></tr></thead>
                <tbody>
                  {snap.lifts.map((l) => (
                    <tr key={l.name}><td>{l.name}</td><td className="right muted">{fmt(l.weight, 1)} kg × {l.reps}</td><td className="right">{fmt(l.e1rm, 1)} kg</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

export function SignedImg({ path, className = '' }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let alive = true
    progressPhotoUrl(path).then((u) => alive && setUrl(u)).catch(() => {})
    return () => { alive = false }
  }, [path])
  return url ? <img src={url} alt="" className={className} /> : <span className={`img-wait ${className}`} />
}
