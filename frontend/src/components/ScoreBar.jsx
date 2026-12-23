// A bar from 0 (real) to 1 (fake), with the 0.5 decision line
export default function ScoreBar({ value, small }) {
  const known = typeof value === 'number'
  const pct = known ? Math.round(value * 100) : 0
  const tone = known ? (value >= 0.5 ? 'fake' : 'real') : 'none'
  return (
    <div className={`scorebar ${small ? 'small' : ''}`} aria-hidden="true">
      {known && <div className={`scorebar-fill ${tone}`} style={{ width: `${Math.max(2, pct)}%` }} />}
      <div className="scorebar-threshold" />
    </div>
  )
}
