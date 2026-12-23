import Icon from './Icon.jsx'
import ScoreBar from './ScoreBar.jsx'
import { partLabel, partName, partNote } from '../services/describe.js'
import { useT } from '../i18n/context.js'

const ICON = { video: 'face', audio: 'voice', image: 'image' }

export default function PartCards({ parts }) {
  const { t } = useT()
  return (
    <div className={`parts-grid n${parts.length}`}>
      {parts.map((p) => {
        const known = typeof p.pFake === 'number'
        const tone = known ? (p.pFake >= 0.5 ? 'fake' : 'real') : 'none'
        const note = partNote(t, p)
        return (
          <article key={p.key} className={`card part-card ${tone}`}>
            <header>
              <span className="part-icon"><Icon name={ICON[p.key]} size={20} /></span>
              <div>
                <h3>{partName(t, p)}</h3>
                <span className="muted small">{t(`p.model.${p.key}`)}</span>
              </div>
              <strong className={`part-score ${tone}`}>{known ? `${Math.round(p.pFake * 100)}%` : '—'}</strong>
            </header>
            <ScoreBar value={p.pFake} />
            <p className={`part-label ${tone}`}>{partLabel(t, p)}</p>
            {note && <p className="muted small">{note}</p>}
          </article>
        )
      })}
    </div>
  )
}
