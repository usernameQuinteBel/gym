export default function Switch({ checked, onChange, label }) {
  return (
    <span className="switch">
      <input type="checkbox" role="switch" checked={checked} aria-label={label}
        onChange={(e) => onChange(e.target.checked)} />
      <span />
    </span>
  )
}
