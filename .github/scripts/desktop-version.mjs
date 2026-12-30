// Zet het versienummer van de pc-app op 0.1.<buildnummer> en zet de ingebouwde updater aan
// als er een ondertekeningssleutel is (geheim TAURI_SIGNING_PRIVATE_KEY) en een publieke sleutel
// in apps/desktop/src-tauri/updater.pub. Zonder die twee bouwt de app gewoon zonder updater.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const conf = 'apps/desktop/src-tauri/tauri.conf.json'
const pubFile = 'apps/desktop/src-tauri/updater.pub'
const c = JSON.parse(readFileSync(conf, 'utf8'))
c.version = `0.1.${process.env.GITHUB_RUN_NUMBER ?? 0}`

const pub = existsSync(pubFile) ? readFileSync(pubFile, 'utf8').trim() : ''
const signed = !!process.env.TAURI_SIGNING_PRIVATE_KEY && !!pub
if (signed) {
  c.bundle.createUpdaterArtifacts = true
  c.plugins = { ...(c.plugins ?? {}), updater: {
    pubkey: pub,
    endpoints: ['https://github.com/usernameQuinteBel/gym/releases/latest/download/latest.json'],
    windows: { installMode: 'passive' },
  } }
}
writeFileSync(conf, JSON.stringify(c, null, 2))
console.log(`versie ${c.version}, updater ${signed ? 'aan' : 'uit (geen sleutel)'}`)
