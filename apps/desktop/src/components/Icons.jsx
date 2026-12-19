const base = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
export const OverviewIcon = () => <svg {...base}><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></svg>
export const BodyIcon = () => <svg {...base}><circle cx="12" cy="4.5" r="2" /><path d="M5 8.5h14M12 8.5v6M9 21l3-6.5 3 6.5" /></svg>
export const GrowthIcon = () => <svg {...base}><path d="M4 19h16" /><path d="m5 15 4.5-4.5 3.5 3 6-6.5" /><path d="M15 7h4v4" /></svg>
export const SettingsIcon = () => <svg {...base}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z" /></svg>
export const DumbbellIcon = () => <svg {...base}><path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11" /></svg>
export const HistoryIcon = () => <svg {...base}><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" /><path d="M3.5 4v4h4" /><path d="M12 7.5V12l3 2" /></svg>
export const ChevronLeftIcon = () => <svg {...base} width={16} height={16}><path d="m15 5-7 7 7 7" /></svg>
export const SchemaIcon = () => <svg {...base}><rect x="3.5" y="4.5" width="17" height="16" rx="2" /><path d="M3.5 9.5h17M8 3v3M16 3v3M8 13.5h3M8 17h6" /></svg>
export const PhotoIcon = () => <svg {...base}><rect x="3.5" y="5.5" width="17" height="14" rx="2" /><circle cx="12" cy="12.5" r="3.5" /><path d="M8.5 5.5 10 3.5h4l1.5 2" /></svg>
export const FriendsIcon = () => <svg {...base}><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" /><path d="M15.5 5.2a3 3 0 0 1 0 5.6M17.5 14.2a5.5 5.5 0 0 1 3 5.3" /></svg>
export const ChatIcon = () => <svg {...base}><path d="M20.5 12a7.5 7.5 0 0 1-11 6.6L4 20l1.4-4.6A7.5 7.5 0 1 1 20.5 12Z" /></svg>
// Logo: volgt het thema van de app (licht/donker), niet alleen dat van het systeem
export const Logo = ({ size = 28 }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" className="logo">
    <defs>
      <linearGradient id="logo-ring" gradientUnits="userSpaceOnUse" x1="10" y1="54" x2="54" y2="10">
        <stop offset="0" style={{ stopColor: 'var(--logo-1)' }} />
        <stop offset=".55" style={{ stopColor: 'var(--logo-2)' }} />
        <stop offset="1" style={{ stopColor: 'var(--logo-3)' }} />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="15" style={{ fill: 'var(--logo-bg)' }} />
    <circle cx="32" cy="32" r="19" fill="none" strokeWidth="8" style={{ stroke: 'var(--logo-track)' }} />
    <path d="M32.00 13.00A19 19 0 1 1 13.65 27.08" fill="none" stroke="url(#logo-ring)" strokeWidth="8" strokeLinecap="round" />
  </svg>
)
