import { L } from '@gym/shared/i18n'
import { LINUX_APPIMAGE, LINUX_DEB, WINDOWS_DOWNLOAD, isLinuxVisitor } from '../downloads'
import { LinuxIcon, WindowsIcon } from './Media'

// Downloadknop voor het systeem van de bezoeker
export function DownloadButton({ className = 'btn btn-primary btn-big', short = false, ...rest }) {
  const linux = isLinuxVisitor()
  return (
    <a className={className} href={linux ? LINUX_APPIMAGE : WINDOWS_DOWNLOAD} {...rest}>
      {linux ? <LinuxIcon /> : <WindowsIcon />}
      {' '}{short ? 'Download' : linux ? L('Download voor Linux', 'Download for Linux') : L('Download voor Windows', 'Download for Windows')}
    </a>
  )
}

// Kleine regel met de andere downloads
export function OtherDownloads({ className = 'other-dl' }) {
  const linux = isLinuxVisitor()
  return (
    <p className={className}>
      {linux ? (
        <>{L('Liever', 'Prefer a')} <a href={LINUX_DEB}>.deb</a>{L(' voor Ubuntu en Debian, of de versie voor ', ' for Ubuntu and Debian, or the version for ')}<a href={WINDOWS_DOWNLOAD}>Windows</a>.</>
      ) : (
        <>{L('Ook voor Linux: ', 'Also for Linux: ')}<a href={LINUX_APPIMAGE}>AppImage</a> {L('of', 'or')} <a href={LINUX_DEB}>.deb</a>.</>
      )}
    </p>
  )
}
