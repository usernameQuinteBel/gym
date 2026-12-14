export default function Placeholder({ title, text }) {
  return (
    <header className="page-header">
      <h1 className="title">{title}</h1>
      <p className="muted">{text}</p>
    </header>
  )
}
