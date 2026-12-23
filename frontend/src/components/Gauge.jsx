import { useT } from '../i18n/context.js'

// Half-circle gauge from 0% (real) to 100% (fake), with the 50% decision line
export default function Gauge({ value, size = 220 }) {
  const { t } = useT()
  const known = typeof value === 'number'
  const v = known ? Math.min(1, Math.max(0, value)) : 0
  const r = 80
  const cx = 100
  const cy = 100
  const len = Math.PI * r
  const tone = !known ? 'none' : v >= 0.5 ? 'fake' : 'real'
  const angle = Math.PI * (1 - v)
  const tip = [cx + r * Math.cos(angle), cy - r * Math.sin(angle)]
  const label = t('gauge.label')

  return (
    <div className={`gauge ${tone}`} style={{ width: size }}>
      <svg viewBox="0 0 200 118" role="img" aria-label={known ? `${Math.round(v * 100)}% ${label}` : '—'}>
        <path className="gauge-track" d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} />
        <path className="gauge-fill" d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} style={{ strokeDasharray: len, strokeDashoffset: len * (1 - v) }} />
        <line className="gauge-mid" x1={cx} y1={cy - r - 9} x2={cx} y2={cy - r + 9} />
        {known && <circle className="gauge-dot" cx={tip[0]} cy={tip[1]} r="7" />}
        <text className="gauge-end" x={cx - r} y={cy + 16} textAnchor="middle">{t('gauge.real')}</text>
        <text className="gauge-end" x={cx + r} y={cy + 16} textAnchor="middle">{t('gauge.fake')}</text>
      </svg>
      <div className="gauge-value">
        <strong>{known ? `${Math.round(v * 100)}%` : '—'}</strong>
        <span>{label}</span>
      </div>
    </div>
  )
}
