import Sheet from './Sheet'
import AppButton from './AppButton'

export default function ConfirmDialog({ open, title, text, confirmLabel = 'Bevestigen', danger = false, busy = false, onConfirm, onCancel }) {
  return (
    <Sheet open={open} title={title} onClose={onCancel}>
      {text && <p className="muted">{text}</p>}
      <div className="stack">
        <AppButton variant={danger ? 'danger-solid' : 'primary'} loading={busy} onClick={onConfirm}>{confirmLabel}</AppButton>
        <AppButton variant="secondary" onClick={onCancel}>Annuleren</AppButton>
      </div>
    </Sheet>
  )
}
