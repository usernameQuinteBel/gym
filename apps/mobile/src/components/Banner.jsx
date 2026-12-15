import { AlertIcon } from './Icons'

export default function ErrorBanner({ children }) {
  if (!children) return null
  return <p className="banner error" role="alert"><AlertIcon /> <span>{children}</span></p>
}
