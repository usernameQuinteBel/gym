import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { hasImportKey, hevyShortcutUrl, newImportKey } from '@gym/shared/hevy'
import { L, locale } from '@gym/shared/i18n'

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
        <p>{L('Log in om je persoonlijke link te maken.', 'Sign in to make your personal link.')}</p>
        <div className="actions">
          <Link className="btn btn-primary" to={`/inloggen?terug=${back}`}>{L('Inloggen', 'Sign in')}</Link>
          <Link className="btn" to={`/registreren?terug=${back}`}>{L('Account maken', 'Create account')}</Link>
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
            <button type="button" className="btn btn-primary" onClick={copy}>{copied ? L('Gekopieerd', 'Copied') : L('Kopieer link', 'Copy link')}</button>
          </div>
          <p className="note">{L('Je ziet deze link maar één keer: plak hem meteen in het vakje URL. Deel hem met niemand, want met de link kan iemand workouts in jouw account zetten.', 'You only see this link once: paste it into the URL field right away. Don’t share it, because anyone with the link can add workouts to your account.')}</p>
        </>
      ) : (
        <>
          <p>{made ? L(`Je hebt al een link sinds ${new Date(made).toLocaleDateString(locale())}. Een nieuwe maken zet de oude uit.`, `You have had a link since ${new Date(made).toLocaleDateString(locale())}. Making a new one turns the old one off.`) : L('Maak je link en kopieer hem. Hij werkt alleen voor jouw account.', 'Make your link and copy it. It only works for your account.')}</p>
          <div className="actions">
            <button type="button" className="btn btn-primary" onClick={make}>{made ? L('Maak een nieuwe link', 'Make a new link') : L('Maak mijn link', 'Make my link')}</button>
          </div>
        </>
      )}
      {err && <p className="error">{err}</p>}
    </div>
  )
}
