import { useLocation, useNavigate } from 'react-router-dom'
import { ChevronLeftIcon } from './Icons'

// Terug naar de vorige pagina in de app; zonder vorige pagina naar `fallback`
export default function BackLink({ fallback = '/' }) {
  const navigate = useNavigate()
  const location = useLocation()
  const canGoBack = location.key !== 'default'
  return (
    <button type="button" className="back" onClick={() => (canGoBack ? navigate(-1) : navigate(fallback))}>
      <ChevronLeftIcon /> Terug
    </button>
  )
}
