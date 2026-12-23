import Icon from './Icon.jsx'
import { useT } from '../i18n/context.js'

const ICONS = { upload: 'upload', video: 'face', audio: 'voice', image: 'image', fusion: 'fusion' }
const ORDER = ['upload', 'video', 'audio', 'image', 'fusion']

export default function AnalysisProgress({ steps, elapsed }) {
  const { t } = useT()
  const list = ORDER.filter((k) => steps[k])
  return (
    <div className="card progress-card">
      <div className="scan-visual" aria-hidden="true">
        <div className="scan-face" />
        <div className="scan-line" />
      </div>
      <div className="progress-head">
        <h3>{t('prog.title')}</h3>
        <span className="muted mono">{elapsed.toFixed(1)} s</span>
      </div>
      <ol className="progress-steps">
        {list.map((k) => {
          const state = steps[k]
          return (
            <li key={k} className={`pstep ${state}`}>
              <span className="pstep-icon">
                {state === 'done' ? <Icon name="check" size={16} /> : state === 'error' ? <Icon name="cross" size={16} /> : <Icon name={ICONS[k]} size={16} />}
              </span>
              <span>{t(`prog.${k}`)}</span>
              <span className="pstep-state">{t(`prog.${state}`)}</span>
            </li>
          )
        })}
      </ol>
      <p className="muted small">{t('prog.hint')}</p>
    </div>
  )
}
