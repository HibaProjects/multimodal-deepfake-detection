import Icon from './Icon.jsx'
import { useT } from '../i18n/context.js'

export default function HistoryPanel({ items, onOpen, onClear, activeId }) {
  const { t, lang } = useT()
  const ago = (iso) => {
    const s = (Date.now() - new Date(iso).getTime()) / 1000
    if (s < 60) return t('h.now')
    if (s < 3600) return t('h.min', { n: Math.floor(s / 60) })
    if (s < 86400) return t('h.hour', { n: Math.floor(s / 3600) })
    return new Date(iso).toLocaleDateString(lang)
  }
  return (
    <section className="card history no-print">
      <div className="section-head">
        <h3><Icon name="clock" size={18} /> {t('h.title')}</h3>
        {items.length > 0 && (
          <button className="link small" onClick={onClear}>
            <Icon name="trash" size={14} /> {t('h.clear')}
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="muted small">{t('h.empty')}</p>
      ) : (
        <ul className="history-list">
          {items.map((r) => (
            <li key={r.id}>
              <button className={`history-item${r.id === activeId ? ' active' : ''}`} onClick={() => onOpen(r)}>
                {r.thumb ? <img src={r.thumb} alt="" /> : <span className="history-ph"><Icon name={r.modality === 'audio' ? 'voice' : 'play'} size={16} /></span>}
                <span className="history-name">
                  <strong>{r.fileName}</strong>
                  <span className="muted small">{ago(r.date)}</span>
                </span>
                <span className={`pill ${r.verdict.toLowerCase()}`}>
                  {r.verdict === 'UNKNOWN' ? '?' : t(`v.${r.verdict}`).split(' ').pop()} {typeof r.pFake === 'number' && `${Math.round(r.pFake * 100)}%`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
