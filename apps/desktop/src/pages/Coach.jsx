import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { localDay } from '@gym/shared'
import {
  askCoach, buildSnapshot, clearCoachMessages, coachContext, createProgressPhoto,
  listCoachMessages, listProgressPhotos, uploadProgressPhoto,
} from '@gym/shared/coach'
import { useTraining } from '../lib'
import Info from '../components/Info'
import GoalEditor from '@gym/shared/goal'
import { MUSCLES } from '@gym/shared'
import { muscleLoad, strengthChange } from '@gym/shared/stats'
import { getActiveSplit } from '@gym/shared/splits'
import { SignedImg } from './Photos'
import { dateFormat, t } from '@gym/shared/i18n'

const dateFmt = dateFormat({ day: 'numeric', month: 'short', year: 'numeric' })

export default function Coach() {
  const { user, profile, updateProfile } = useAuth()
  const needsGoal = profile && (!profile.goal_name || profile.goal_rep_min == null || profile.goal_rep_max == null)
  const location = useLocation()
  const { sessions } = useTraining(365)
  const [messages, setMessages] = useState(null)
  const [photos, setPhotos] = useState([])
  const [text, setText] = useState('')
  const [photo, setPhoto] = useState(location.state?.photo ?? null)
  const [picking, setPicking] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const listRef = useRef(null)
  const fileRef = useRef(null)

  useEffect(() => {
    Promise.all([listCoachMessages(user.id), listProgressPhotos(user.id)])
      .then(([m, p]) => { setMessages(m); setPhotos(p) })
      .catch((e) => setError(e.message))
  }, [user.id])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages, sending])

  const context = useMemo(() => (sessions ? coachContext(sessions, profile) : ''), [sessions, profile])
  const [split, setSplit] = useState(null)
  useEffect(() => { getActiveSplit(user.id).then((sp) => setSplit(sp?.name ?? null)).catch(() => {}) }, [user.id])

  // Wat de coach meekrijgt, kort samengevat
  const seen = useMemo(() => {
    if (!sessions) return null
    const recent = sessions.filter((x) => x.start >= new Date(Date.now() - 30 * 86400000))
    const change = strengthChange(sessions.filter((x) => x.start >= new Date(Date.now() - 84 * 86400000)))
    const strong = Object.entries(change).sort((a, b) => b[1].pct - a[1].pct).slice(0, 2).map(([m]) => MUSCLES[m])
    const load = muscleLoad(recent)
    const weak = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'abs']
      .sort((a, b) => load[a].sets - load[b].sets).slice(0, 2).map((m) => MUSCLES[m])
    return { workouts: recent.length, strong: strong.join(', '), weak: weak.join(', ') }
  }, [sessions])
  const today = new Date().toDateString()
  const askedToday = (messages ?? []).filter((m) => m.role === 'user' && (!m.created_at || new Date(m.created_at).toDateString() === today)).length

  async function send(e) {
    e?.preventDefault()
    const message = text.trim()
    if ((!message && !photo) || sending) return
    setSending(true)
    setError('')
    const pending = { id: `tmp${Date.now()}`, role: 'user', content: message || t('Wat zie je op deze foto?'), image_path: photo?.image_path ?? null }
    setMessages((m) => [...m, pending])
    setText('')
    const sentPhoto = photo
    setPhoto(null)
    try {
      const { reply } = await askCoach({ message, imagePath: sentPhoto?.image_path, context })
      setMessages((m) => [...m, { id: `tmp${Date.now()}r`, role: 'assistant', content: reply }])
    } catch (err) {
      setError(err.message)
      setMessages((m) => m.filter((x) => x.id !== pending.id))
      setText(message)
      setPhoto(sentPhoto)
    } finally {
      setSending(false)
    }
  }

  async function uploadNew(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPicking(false)
    try {
      const path = await uploadProgressPhoto(user.id, file)
      const row = await createProgressPhoto(user.id, { taken_on: localDay(), image_path: path, snapshot: sessions ? buildSnapshot(sessions, profile) : {} })
      setPhotos((p) => [row, ...p])
      setPhoto(row)
    } catch (err) { setError(err.message) }
  }

  return (
    <div className="page coach-page">
      <header className="page-head page-head-row">
        <h1>Coach</h1>
        {!!messages?.length && (
          <button type="button" className="btn btn-plain" onClick={async () => { await clearCoachMessages(user.id); setMessages([]) }}>{t('Gesprek wissen')}</button>
        )}
      </header>

      <div className="coach-layout">
      <section className="chat-card">
      {needsGoal && (
        <GoalEditor profile={profile} onSave={updateProfile} render={({ nameInput, minInput, maxInput, error: err }) => (
          <div className="goal-ask">
            <div>
              <strong>{t('Wat is je doel?')} <Info>{t('De coach stemt zijn advies af op je doel en het aantal herhalingen.')}</Info></strong>
            </div>
            <span className="text-input">{nameInput}</span>
            <span className="range-inputs">{minInput}<span className="muted">–</span>{maxInput}<span className="muted small">reps</span></span>
            {err && <p className="error">{err}</p>}
          </div>
        )} />
      )}
      <div className="chat" ref={listRef}>
        {!messages && !error && <div className="loading"><div className="spinner" /></div>}
        {messages?.map((m) => (
          <div key={m.id} className={`msg ${m.role}`}>
            {m.image_path && <SignedImg path={m.image_path} className="msg-img" />}
            <Rich text={m.content} />
          </div>
        ))}
        {sending && <div className="msg assistant"><div className="typing"><i /><i /><i /></div></div>}
      </div>

      {error && <p className="error">{error}</p>}

      <form className="composer" onSubmit={send}>
        {photo && (
          <div className="attach">
            <SignedImg path={photo.image_path} />
            <span>{dateFmt.format(new Date(`${photo.taken_on}T12:00:00`))}</span>
            <button type="button" className="btn btn-plain icon" aria-label={t('Foto weghalen')} onClick={() => setPhoto(null)}>×</button>
          </div>
        )}
        <div className="composer-row">
          <div className="attach-wrap">
            <button type="button" className="btn" onClick={() => setPicking((v) => !v)} aria-expanded={picking}>{t('Foto')}</button>
            {picking && (
              <div className="photo-pop">
                <button type="button" className="photo-pop-new" onClick={() => fileRef.current?.click()}>{t('Nieuwe foto')}</button>
                {photos.map((p) => (
                  <button key={p.id} type="button" onClick={() => { setPhoto(p); setPicking(false) }} title={dateFmt.format(new Date(`${p.taken_on}T12:00:00`))}>
                    <SignedImg path={p.image_path} />
                  </button>
                ))}
              </div>
            )}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={uploadNew} />
          </div>
          <textarea
            className="input"
            rows={1}
            value={text}
            placeholder={t('Stel een vraag')}
            maxLength={2000}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) send(e) }}
          />
          <button type="submit" className="btn btn-primary" disabled={sending || (!text.trim() && !photo)}>{t('Verstuur')}</button>
        </div>
      </form>
      </section>

      <aside className="side-stack coach-side">
        <section className="section card-tight">
          <h2>{t('Wat de coach ziet')}</h2>
          <dl className="facts-list">
            <div><dt>Split</dt><dd>{split ?? t('geen')}</dd></div>
            <div><dt>{t('Workouts, 30 dagen')}</dt><dd>{seen ? seen.workouts : '–'}</dd></div>
            <div><dt>{t('Sterkst')}</dt><dd>{seen?.strong || '–'}</dd></div>
            <div><dt>{t('Minst getraind')}</dt><dd>{seen?.weak || '–'}</dd></div>
            <div><dt>{t('Laatste foto')}</dt><dd>{photos[0] ? dateFmt.format(new Date(`${photos[0].taken_on}T12:00:00`)) : t('geen')}</dd></div>
          </dl>
        </section>
        <section className="section card-tight">
          <h2>{t('Vragen vandaag')}</h2>
          <span className="kpi-value">{t('{a} van {b}', { a: askedToday, b: 60 })}</span>
        </section>
      </aside>
      </div>
    </div>
  )
}

// Eenvoudige opmaak: alinea's, lijstjes met - of 1., en **vet**
function Rich({ text }) {
  const blocks = text.split(/\n{2,}/)
  return blocks.map((b, i) => {
    const lines = b.split('\n')
    if (lines.every((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l))) {
      const ordered = /^\s*\d/.test(lines[0])
      const Tag = ordered ? 'ol' : 'ul'
      return <Tag key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*([-*•]|\d+[.)])\s+/, ''))}</li>)}</Tag>
    }
    return <p key={i}>{lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l.replace(/^#+\s*/, ''))}</Fragment>)}</p>
  })
}

function inline(s) {
  return s.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part))
}
