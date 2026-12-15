import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { localDay } from '@gym/shared'
import {
  askCoach, buildSnapshot, clearCoachMessages, coachContext, createProgressPhoto,
  listCoachMessages, listProgressPhotos, uploadProgressPhoto,
} from '@gym/shared/coach'
import { useTraining } from '../lib'
import { SignedImg } from './Photos'

const dateFmt = new Intl.DateTimeFormat('nl-BE', { day: 'numeric', month: 'short', year: 'numeric' })

export default function Coach() {
  const { user, profile } = useAuth()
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

  async function send(e) {
    e?.preventDefault()
    const message = text.trim()
    if ((!message && !photo) || sending) return
    setSending(true)
    setError('')
    const pending = { id: `tmp${Date.now()}`, role: 'user', content: message || 'Wat zie je op deze foto?', image_path: photo?.image_path ?? null }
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
          <button type="button" className="btn btn-plain" onClick={async () => { await clearCoachMessages(user.id); setMessages([]) }}>Gesprek wissen</button>
        )}
      </header>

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
            <button type="button" className="btn btn-plain icon" aria-label="Foto weghalen" onClick={() => setPhoto(null)}>×</button>
          </div>
        )}
        <div className="composer-row">
          <div className="attach-wrap">
            <button type="button" className="btn" onClick={() => setPicking((v) => !v)} aria-expanded={picking}>Foto</button>
            {picking && (
              <div className="photo-pop">
                <button type="button" className="photo-pop-new" onClick={() => fileRef.current?.click()}>Nieuwe foto</button>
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
            placeholder="Stel een vraag"
            maxLength={2000}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) send(e) }}
          />
          <button type="submit" className="btn btn-primary" disabled={sending || (!text.trim() && !photo)}>Verstuur</button>
        </div>
      </form>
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
