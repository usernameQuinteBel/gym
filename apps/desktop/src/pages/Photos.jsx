import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { localDay } from '@gym/shared'
import {
  assessPhoto, buildSnapshot, coachContext, createProgressPhoto, deleteProgressPhoto, listProgressPhotos,
  progressPhotoUrl, updateProgressPhoto, uploadProgressPhoto,
} from '@gym/shared/coach'
import { fmt, useTraining } from '../lib'
import { dateFormat, t } from '@gym/shared/i18n'

const longDate = dateFormat({ day: 'numeric', month: 'long', year: 'numeric' })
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

  const open = photos?.find((p) => p.id === openId) ?? (draft ? null : photos?.[0])
  const months = []
  for (const p of photos ?? []) {
    const m = monthFmt.format(asDate(p.taken_on))
    if (months.at(-1)?.m !== m) months.push({ m, items: [] })
    months.at(-1).items.push(p)
  }

  return (
    <div className="page">
      <header className="page-head page-head-row">
        <h1>{t("Foto's")}</h1>
        <button type="button" className="btn btn-primary" onClick={() => fileRef.current?.click()} disabled={!!draft}>{t('Foto toevoegen')}</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
      </header>

      {error && <p className="error">{error}</p>}
      {!photos && !error && <div className="loading"><div className="spinner" /></div>}
      {photos && !photos.length && !draft && <p className="empty">{t("Nog geen foto's. Voeg er een toe; de coach beoordeelt ze en houdt je vooruitgang bij.")}</p>}

      {(!!photos?.length || draft) && (
        <div className="photos-layout">
          <section className="section timeline">
            {months.map(({ m, items }) => (
              <div key={m} className="tl-month">
                <span className="kpi-label">{m}</span>
                <div className="tl-grid">
                  {items.map((p) => (
                    <button key={p.id} type="button" className={'photo-thumb' + (open?.id === p.id ? ' selected' : '')} onClick={() => { setDraft(null); setOpenId(p.id) }}>
                      <SignedImg path={p.image_path} />
                      <span>{dayMonth.format(asDate(p.taken_on))}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>

          {draft ? (
            <>
              <div className="photo-stage"><img src={draft.preview} alt="" /></div>
              <aside className="photo-info">
                <section className="section card-tight">
                  <h2>{t('Nieuwe foto')}</h2>
                  <div className="field">
                    <span>{t('Datum')}</span>
                    {draft.otherDate
                      ? <input type="date" className="input" value={draft.taken_on} max={localDay()} onChange={(e) => setDraft({ ...draft, taken_on: e.target.value || localDay() })} />
                      : <p className="date-line">{t('Vandaag')} <button type="button" className="link-btn" onClick={() => setDraft({ ...draft, otherDate: true })}>{t('Andere datum')}</button></p>}
                  </div>
                  <label className="field"><span>{t('Notitie')}</span>
                    <textarea className="input" rows={3} maxLength={1000} value={draft.note} placeholder={t('Optioneel, bv. wat je vandaag getraind hebt')}
                      onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
                  </label>
                  <div className="head-actions">
                    <button type="button" className="btn btn-primary" onClick={save} disabled={busy}>{busy ? t('Uploaden…') : t('Opslaan en beoordelen')}</button>
                    <button type="button" className="btn btn-plain" onClick={() => { URL.revokeObjectURL(draft.preview); setDraft(null) }}>{t('Annuleren')}</button>
                  </div>
                </section>
              </aside>
            </>
          ) : open && (
            <PhotoDetail
              key={open.id}
              photo={open}
              assessing={assessing === open.id}
              onAssess={() => assess(open)}
              onChange={(fields) => setPhotos((list) => list.map((p) => (p.id === open.id ? { ...p, ...fields } : p)))}
              onDelete={async () => {
                await deleteProgressPhoto(open)
                setPhotos((list) => list.filter((p) => p.id !== open.id))
                setOpenId(null)
              }}
              onAsk={() => navigate('/coach', { state: { photo: open } })}
            />
          )}
        </div>
      )}
    </div>
  )
}

const dayMonth = dateFormat({ day: 'numeric', month: 'short' })
const monthFmt = dateFormat({ month: 'long', year: 'numeric' })

function PhotoDetail({ photo, assessing, onAssess, onChange, onDelete, onAsk }) {
  const [fields, setFields] = useState({ note: photo.note ?? '', good: photo.good ?? '', improve: photo.improve ?? '' })
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    setFields({ note: photo.note ?? '', good: photo.good ?? '', improve: photo.improve ?? '' })
  }, [photo.note, photo.good, photo.improve])
  const snap = photo.snapshot ?? {}

  const saveField = async (key) => {
    const value = fields[key].trim() || null
    if (value === (photo[key] ?? null)) return
    try {
      await updateProgressPhoto(photo.id, { [key]: value })
      onChange({ [key]: value })
    } catch (e) { setError(e.message) }
  }

  return (
    <>
      <div className="photo-stage"><SignedImg path={photo.image_path} /></div>
      <aside className="photo-info">
        <section className="section card-tight">
          <h2>{longDate.format(asDate(photo.taken_on))}</h2>
          <span className="muted">{snap.workoutsPerWeek != null ? t('{n} workouts per week', { n: fmt(snap.workoutsPerWeek, 1) }) : t('Geen trainingsgegevens bij deze foto')}{snap.goal ? ` · ${snap.goal}` : ''}</span>
        </section>
        {[['good', 'Goed'], ['improve', 'Werkpunten']].map(([key, label]) => (
          <section key={key} className="section card-tight assess-card">
            <h2>{t(label)}</h2>
            {assessing
              ? <div className="skeleton" style={{ height: 120 }} />
              : <textarea className="bare-text assess-text" maxLength={1000} value={fields[key]} placeholder={assessing ? '' : t('Nog geen beoordeling')}
                  onChange={(e) => setFields({ ...fields, [key]: e.target.value })} onBlur={() => saveField(key)} />}
          </section>
        ))}
        <section className="section card-tight note-card">
          <label className="note-line"><span className="kpi-label">{t('Notitie')}</span>
            <input className="bare-text" maxLength={1000} value={fields.note} placeholder={t('Optioneel')}
              onChange={(e) => setFields({ ...fields, note: e.target.value })} onBlur={() => saveField('note')} />
          </label>
          {error && <p className="error">{error}</p>}
          <div className="head-actions wrap">
            <button type="button" className="btn" onClick={onAssess} disabled={assessing}>{assessing ? t('Beoordelen…') : t('Opnieuw beoordelen')}</button>
            <button type="button" className="btn btn-plain" onClick={onAsk}>{t('Vraag de coach')}</button>
            {confirm
              ? <button type="button" className="btn btn-danger" onClick={onDelete}>{t('Zeker verwijderen')}</button>
              : <button type="button" className="btn btn-plain" onClick={() => setConfirm(true)}>{t('Verwijderen')}</button>}
          </div>
        </section>
      </aside>
    </>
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
