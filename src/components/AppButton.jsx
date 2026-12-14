export default function AppButton({ variant = 'primary', loading = false, children, ...props }) {
  return (
    <button className={`btn btn-${variant}`} disabled={loading || props.disabled} {...props}>
      {loading ? <span className="spinner small" /> : children}
    </button>
  )
}
