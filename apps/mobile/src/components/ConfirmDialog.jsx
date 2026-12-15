import ActionSheet from './ActionSheet'

export default function ConfirmDialog({ open, title, text, confirmLabel = 'Bevestig', danger = false, busy = false, onConfirm, onCancel }) {
  return (
    <ActionSheet open={open} title={title} message={text} busy={busy} onCancel={onCancel}
      actions={[{ label: confirmLabel, destructive: danger, primary: true, onClick: onConfirm }]} />
  )
}
