// Eén iconenset: 24×24, lijn 2px, afgeronde uiteinden
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }

export const CheckIcon = (p) => <svg {...base} {...p}><path d="M5 12.5 10 17.5 19 7" /></svg>
export const PlusIcon = (p) => <svg {...base} {...p}><path d="M12 5v14M5 12h14" /></svg>
export const TrashIcon = (p) => <svg {...base} {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>
export const ChevronRightIcon = (p) => <svg {...base} {...p}><path d="m9 6 6 6-6 6" /></svg>
export const ChevronLeftIcon = (p) => <svg {...base} {...p}><path d="m15 6-6 6 6 6" /></svg>
export const CloseIcon = (p) => <svg {...base} {...p}><path d="M6 6l12 12M18 6 6 18" /></svg>
export const SearchIcon = (p) => <svg {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
export const ArrowUpIcon = (p) => <svg {...base} {...p}><path d="M12 19V5M6 11l6-6 6 6" /></svg>
export const ArrowDownIcon = (p) => <svg {...base} {...p}><path d="M12 5v14M6 13l6 6 6-6" /></svg>
