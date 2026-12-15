export default function AppButton({ variant = 'secondary', loading = false, className = '', children, ...props }) {
  return (
    <button className={`btn btn-${variant} ${className}`.trim()} disabled={loading || props.disabled} {...props}>
      {loading ? <span className="spinner small" /> : children}
    </button>
  )
}
