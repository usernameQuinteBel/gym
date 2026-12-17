import { getLang, setLang } from '@gym/shared/i18n'

// NL / EN met een schuivend bolletje
export default function LangSwitch({ className = '' }) {
  const lang = getLang()
  const pick = (l) => {
    if (l === lang) return
    if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(() => setLang(l))
    else setLang(l)
  }
  return (
    <div className={'lang ' + className} role="group" aria-label="Taal / Language" data-lang={lang}>
      <span className="lang-pill" aria-hidden="true" />
      <button type="button" aria-pressed={lang === 'nl'} onClick={() => pick('nl')} lang="nl">NL</button>
      <button type="button" aria-pressed={lang === 'en'} onClick={() => pick('en')} lang="en">EN</button>
    </div>
  )
}
