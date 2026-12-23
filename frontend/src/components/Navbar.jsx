import Icon from './Icon.jsx'
import Logo from './Logo.jsx'
import { useT } from '../i18n/context.js'

const LINKS = [
  { id: 'home', icon: 'home' },
  { id: 'dashboard', icon: 'spark' },
  { id: 'about', icon: 'info' },
]

function Dot({ label, state, t }) {
  const cls = state === undefined ? 'checking' : state ? 'online' : 'offline'
  return (
    <span className={`dot-status ${cls}`} title={`${label}: ${t(`nav.${cls}`)}`}>
      <i />
      {label}
    </span>
  )
}

export default function Navbar({ page, onNavigate, online, theme, onTheme }) {
  const { t, lang, setLang } = useT()
  const index = Math.max(0, LINKS.findIndex((l) => l.id === page))

  return (
    <header className="navbar">
      <button className="brand" onClick={() => onNavigate('home')}>
        <span className="brand-mark"><Logo size={34} /></span>
        <span className="brand-text">
          <span>Deepfake<span className="brand-accent">Detector</span></span>
          <small>face · voice · fusion</small>
        </span>
      </button>

      <nav className="nav-pills" aria-label="Pages" style={{ '--i': index, '--n': LINKS.length }}>
        <span className="nav-indicator" aria-hidden="true" />
        {LINKS.map((link) => (
          <button
            key={link.id}
            className={page === link.id ? 'nav-link active' : 'nav-link'}
            aria-current={page === link.id ? 'page' : undefined}
            onClick={() => onNavigate(link.id)}
          >
            <Icon name={link.icon} size={16} />
            <span>{t(`nav.${link.id}`)}</span>
          </button>
        ))}
      </nav>

      <div className="nav-right">
        <div className="nav-status" aria-label={t('nav.models')}>
          <Dot label={t('nav.face')} state={online ? !!online.video : undefined} t={t} />
          <Dot label={t('nav.voice')} state={online ? !!online.audio : undefined} t={t} />
        </div>
        <div className="lang-switch" role="group" aria-label={t('nav.lang')}>
          {['en', 'fr'].map((l) => (
            <button key={l} className={lang === l ? 'active' : ''} aria-pressed={lang === l} onClick={() => setLang(l)}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <button className="icon-btn" onClick={onTheme} aria-label={theme === 'dark' ? t('nav.light') : t('nav.dark')} title={theme === 'dark' ? t('nav.light') : t('nav.dark')}>
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
        </button>
        {page !== 'dashboard' && (
          <button className="btn primary small nav-cta" onClick={() => onNavigate('dashboard')}>
            <Icon name="upload" size={16} /> {t('nav.analyse')}
          </button>
        )}
      </div>
      <span className="nav-glow" aria-hidden="true" />
    </header>
  )
}
