export default function Placeholder({ title, text }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
      <p className="muted">{text}</p>
    </header>
  )
}
