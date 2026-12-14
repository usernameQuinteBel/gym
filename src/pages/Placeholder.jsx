export default function Placeholder({ title, text }) {
  return (
    <>
      <header className="page-header"><h1>{title}</h1></header>
      <section className="card"><p className="muted">{text}</p></section>
    </>
  )
}
