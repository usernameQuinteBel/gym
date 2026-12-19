import { L } from '@gym/shared/i18n'
import { LINUX_APPIMAGE, LINUX_DEB, LINUX_RPM, WINDOWS_DOWNLOAD, isLinuxVisitor } from '../downloads'
import { Link } from 'react-router-dom'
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
        <>{L('Ook als ', 'Also as ')}<a href={LINUX_DEB}>.deb</a>{L(' (Ubuntu, Debian) en ', ' (Ubuntu, Debian) and ')}<a href={LINUX_RPM}>.rpm</a>{L(' (Fedora), of voor ', ' (Fedora), or for ')}<a href={WINDOWS_DOWNLOAD}>Windows</a>.</>
      ) : (
        <>{L('Ook voor Linux: ', 'Also for Linux: ')}<a href={LINUX_APPIMAGE}>AppImage</a>, <a href={LINUX_DEB}>.deb</a> {L('of', 'or')} <a href={LINUX_RPM}>.rpm</a>.</>
      )}
    </p>
  )
}

// Knop voor het andere systeem: op Windows naar de Linux-downloads, op Linux naar Windows
export function OtherOsButton({ className = 'btn btn-ghost btn-big' }) {
  return isLinuxVisitor()
    ? <a className={className} href={WINDOWS_DOWNLOAD}><WindowsIcon /> Windows</a>
    : <Link className={className} to="/app#linux"><LinuxIcon /> Linux</Link>
}
