import { getLang, setLang } from '@gym/shared/i18n'

// NL / EN met een schuivend bolletje
export default function LangSwitch() {
  const lang = getLang()
  return (
    <div className="lang" role="group" aria-label="Taal / Language" data-lang={lang}>
      <span className="lang-pill" aria-hidden="true" />
      <button type="button" aria-pressed={lang === 'nl'} onClick={() => setLang('nl')} lang="nl">NL</button>
      <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">EN</button>
    </div>
  )
}
