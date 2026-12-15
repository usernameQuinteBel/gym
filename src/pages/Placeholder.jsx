export default function Placeholder({ title, text }) {
  return (
    <header className="page-head">
      <h1 className="large-title">{title}</h1>
      <p className="secondary">{text}</p>
    </header>
  )
}
