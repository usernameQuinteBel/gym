export default function Info({ children, label = 'Uitleg' }) {
  return (
    <span className="info">
      <button type="button" className="info-btn" aria-label={label}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8 7.2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="8" cy="4.9" r="0.95" fill="currentColor" />
        </svg>
      </button>
      <span className="info-tip" role="tooltip">{children}</span>
    </span>
  )
}
