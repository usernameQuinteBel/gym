// Rusttimer na een afgevinkte set: aan of uit, bewaard op dit toestel
const KEY = 'restTimer'

export function restTimerEnabled() {
  try { return localStorage.getItem(KEY) !== 'off' } catch { return true }
}

export function setRestTimerEnabled(on) {
  try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* privémodus */ }
}
