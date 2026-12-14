export default function AppInput({ label, id, ...props }) {
  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{label}</span>
      <input id={id} className="input" {...props} />
    </label>
  )
}
