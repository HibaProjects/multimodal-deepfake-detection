import Gauge from './Gauge.jsx'
import Icon from './Icon.jsx'
import { confidenceTier } from '../services/explain.js'
import { fusionText } from '../services/describe.js'
import { useT } from '../i18n/context.js'

const ICON = { FAKE: 'warn', REAL: 'check', UNCERTAIN: 'info', UNKNOWN: 'info' }

export default function Verdict({ result }) {
  const { t } = useT()
  const { verdict, pFake, fusion, seconds, fileName, example } = result
  const confidence = typeof pFake === 'number' && (verdict === 'FAKE' || verdict === 'REAL') ? Math.round((verdict === 'FAKE' ? pFake : 1 - pFake) * 100) : null
  const how = fusionText(t, fusion)

  return (
    <section className={`card verdict-card ${verdict.toLowerCase()}`}>
      {example && <p className="example-banner">{t('v.example')}</p>}
      <div className="verdict-body">
        <div className="verdict-text">
          <span className={`stamp ${verdict.toLowerCase()}`}>
            <Icon name={ICON[verdict]} size={18} /> {t(`v.${verdict}`)}
          </span>
          <h2 className="verdict-title">{t(`tier.${confidenceTier(pFake)}`)}</h2>
          <p className="muted">
            {confidence !== null && <><strong>{t('v.confidence', { n: confidence })}</strong> · </>}
            {how ? t('v.overall', { text: how }) : t('v.noscore')}
          </p>
          <p className="muted small mono">
            {fileName}
            {seconds !== null && ` · ${t('v.time', { s: Number(seconds).toFixed(1) })}`}
          </p>
        </div>
        <Gauge value={pFake} />
      </div>
    </section>
  )
}
