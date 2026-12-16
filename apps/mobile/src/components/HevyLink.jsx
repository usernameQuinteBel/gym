import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { hasImportKey, hevyShortcutUrl, newImportKey } from '@gym/shared/hevy'

// Je persoonlijke link voor de opdracht "Naar Gym". De sleutel zit in de link.
export default function HevyLink({ back = '/account' }) {
  const { session, user } = useAuth()
  const [made, setMade] = useState(null)
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => { if (user) hasImportKey(user.id).then(setMade) }, [user])

  if (!session) {
    return (
      <div className="box">
        <p>Log in om je persoonlijke link te maken.</p>
        <div className="actions">
          <Link className="btn btn-primary" to={`/inloggen?terug=${back}`}>Inloggen</Link>
          <Link className="btn" to={`/registreren?terug=${back}`}>Account maken</Link>
        </div>
      </div>
    )
  }

  async function make() {
    setErr('')
    try { setLink(hevyShortcutUrl(await newImportKey())); setMade(new Date().toISOString()) } catch (e) { setErr(e.message) }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(link) } catch { /* oud toestel: selecteer zelf */ }
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="box">
      {link ? (
        <>
          <p className="link-out" onClick={(e) => window.getSelection()?.selectAllChildren(e.currentTarget)}>{link}</p>
          <div className="actions">
            <button type="button" className="btn btn-primary" onClick={copy}>{copied ? 'Gekopieerd' : 'Kopieer link'}</button>
          </div>
          <p className="note">Je ziet deze link maar één keer: plak hem meteen in het vakje URL. Deel hem met niemand, want met de link kan iemand workouts in jouw account zetten.</p>
        </>
      ) : (
        <>
          <p>{made ? `Je hebt al een link sinds ${new Date(made).toLocaleDateString('nl-BE')}. Een nieuwe maken zet de oude uit.` : 'Maak je link en kopieer hem. Hij werkt alleen voor jouw account.'}</p>
          <div className="actions">
            <button type="button" className="btn btn-primary" onClick={make}>{made ? 'Maak een nieuwe link' : 'Maak mijn link'}</button>
          </div>
        </>
      )}
      {err && <p className="error">{err}</p>}
    </div>
  )
}
