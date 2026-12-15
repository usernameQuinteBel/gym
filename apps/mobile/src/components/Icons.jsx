// Eén iconenset in de geest van SF Symbols: 24×24, lijn 2px, afgeronde uiteinden.
const line = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
const solid = { viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true }
const s = (size = 20) => ({ width: size, height: size })

export const CheckIcon = ({ size, ...p }) => <svg {...line} {...s(size)} strokeWidth={2.5} {...p}><path d="M5 12.5 10 17.5 19 7" /></svg>
export const PlusIcon = ({ size, ...p }) => <svg {...line} {...s(size)} {...p}><path d="M12 5v14M5 12h14" /></svg>
export const TrashIcon = ({ size, ...p }) => <svg {...line} {...s(size)} {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>
export const ChevronRightIcon = ({ size = 16, ...p }) => <svg {...line} {...s(size)} strokeWidth={2.5} {...p}><path d="m9 5 7 7-7 7" /></svg>
export const ChevronLeftIcon = ({ size = 22, ...p }) => <svg {...line} {...s(size)} strokeWidth={2.5} {...p}><path d="m15 5-7 7 7 7" /></svg>
export const ChevronUpDownIcon = ({ size = 16, ...p }) => <svg {...line} {...s(size)} strokeWidth={2.2} {...p}><path d="m8 9 4-4 4 4M8 15l4 4 4-4" /></svg>
export const CloseIcon = ({ size = 16, ...p }) => <svg {...line} {...s(size)} strokeWidth={2.5} {...p}><path d="M6 6l12 12M18 6 6 18" /></svg>
export const SearchIcon = ({ size = 18, ...p }) => <svg {...line} {...s(size)} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
export const ArrowUpIcon = ({ size, ...p }) => <svg {...line} {...s(size)} {...p}><path d="M12 19V5M6 11l6-6 6 6" /></svg>
export const ArrowDownIcon = ({ size, ...p }) => <svg {...line} {...s(size)} {...p}><path d="M12 5v14M6 13l6 6 6-6" /></svg>
export const EllipsisIcon = ({ size = 22, ...p }) => <svg {...solid} {...s(size)} {...p}><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
export const PlayIcon = ({ size = 14, ...p }) => <svg {...solid} {...s(size)} {...p}><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" /></svg>
export const PauseIcon = ({ size = 14, ...p }) => <svg {...solid} {...s(size)} {...p}><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>
export const CameraIcon = ({ size, ...p }) => <svg {...line} {...s(size)} {...p}><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13.5" r="3.5" /></svg>
export const CheckCircleIcon = ({ size = 18, ...p }) => <svg {...solid} {...s(size)} {...p}><path fillRule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.7 7.7a1 1 0 0 0-1.4-1.4L10.5 13l-1.8-1.8a1 1 0 0 0-1.4 1.4l2.5 2.5a1 1 0 0 0 1.4 0l5.5-5.4Z" /></svg>
export const AlertIcon = ({ size = 18, ...p }) => <svg {...line} {...s(size)} {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg>

// Tabbalk: omlijnd als niet actief, gevuld als actief
export function HomeTab({ active }) {
  return active
    ? <svg {...solid} {...s(26)}><path d="M11.3 2.6a1 1 0 0 1 1.4 0l8.5 8a1 1 0 0 1 .3.7V20a2 2 0 0 1-2 2h-4a1 1 0 0 1-1-1v-5h-5v5a1 1 0 0 1-1 1h-4a2 2 0 0 1-2-2v-8.7a1 1 0 0 1 .3-.7l8.5-8Z" /></svg>
    : <svg {...line} {...s(26)} strokeWidth={1.8}><path d="M3.5 11 12 3.5l8.5 7.5V20a1 1 0 0 1-1 1h-4.5v-6h-6v6H4.5a1 1 0 0 1-1-1Z" /></svg>
}
export function WorkoutTab({ active }) {
  return (
    <svg {...line} {...s(26)} strokeWidth={active ? 2.6 : 1.8}>
      <path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11" />
    </svg>
  )
}
export function FriendsTab({ active }) {
  return active
    ? <svg {...solid} {...s(26)}><circle cx="9" cy="8" r="4" /><path d="M1.5 20.2C2.3 16 5.3 13.5 9 13.5s6.7 2.5 7.5 6.7a1 1 0 0 1-1 1.3h-13a1 1 0 0 1-1-1.3Z" /><circle cx="17" cy="8.5" r="3" /><path d="M17.5 13.6c2.7.4 4.6 2.6 5 5.6a1 1 0 0 1-1 1.3h-3.2a8.5 8.5 0 0 0-2.4-6.4c.5-.3 1-.5 1.6-.5Z" /></svg>
    : <svg {...line} {...s(26)} strokeWidth={1.8}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20.5c.6-3.7 3.2-6 6.5-6s5.9 2.3 6.5 6Z" /><path d="M16 4.8a3.3 3.3 0 0 1 0 6.4M18 14.6c2 .7 3.3 2.7 3.6 5.9" /></svg>
}
export function ProfileTab({ active }) {
  return active
    ? <svg {...solid} {...s(26)}><path fillRule="evenodd" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21ZM12 6a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Zm-6 12.2c1.3-1.9 3.5-3.2 6-3.2s4.7 1.3 6 3.2a8.5 8.5 0 0 1-12 0Z" /></svg>
    : <svg {...line} {...s(26)} strokeWidth={1.8}><circle cx="12" cy="12" r="9.5" /><circle cx="12" cy="9.5" r="3" /><path d="M6.3 18.5c1.2-2 3.3-3.3 5.7-3.3s4.5 1.3 5.7 3.3" /></svg>
}
export const DesktopIcon = ({ size, ...p }) => <svg {...line} {...s(size)} {...p}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></svg>
