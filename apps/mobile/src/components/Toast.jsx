import { CheckCircleIcon } from './Icons'

export default function Toast({ text }) {
  if (!text) return null
  return <p className="toast" role="status"><CheckCircleIcon /> {text}</p>
}
