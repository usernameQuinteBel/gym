import { useNavigate } from 'react-router-dom'
import { ChevronLeftIcon } from './Icons'

// Balk bovenaan met terugknop (zoals in iOS), optionele titel en acties rechts
export default function NavBar({ back, backLabel = 'Terug', title, right }) {
  const navigate = useNavigate()
  return (
    <div className="navbar">
      <div className="navbar-left">
        {back !== false && (
          <button type="button" className="text-btn" onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))}>
            <ChevronLeftIcon /> {backLabel}
          </button>
        )}
      </div>
      <div className="navbar-title">{title}</div>
      <div className="navbar-right">{right}</div>
    </div>
  )
}
