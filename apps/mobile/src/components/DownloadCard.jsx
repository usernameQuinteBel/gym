import { WINDOWS_DOWNLOAD } from '../lib/downloads'

// Knop om de pc-app te downloaden
export default function DownloadCard() {
  return <a className="download-btn" href={WINDOWS_DOWNLOAD} download>Download de app</a>
}
