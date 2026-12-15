import { DesktopIcon } from './Icons'
import { WINDOWS_DOWNLOAD } from '../lib/downloads'

// Opvallende kaart om de pc-app te downloaden
export default function DownloadCard() {
  return (
    <div className="download-card">
      <span className="download-icon"><DesktopIcon size={26} /></span>
      <span className="download-text">
        <strong>Gym voor Windows</strong>
        <span>Statistieken, 3D-spieren en je coach op je pc</span>
      </span>
      <a className="download-btn" href={WINDOWS_DOWNLOAD} download>Downloaden</a>
    </div>
  )
}
