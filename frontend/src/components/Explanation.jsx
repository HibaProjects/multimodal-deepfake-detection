import Icon from './Icon.jsx'
import { explain } from '../services/explain.js'
import { useT } from '../i18n/context.js'

const ICON = { fake: 'warn', real: 'check', neutral: 'info' }

export default function Explanation({ result }) {
  const { t } = useT()
  const lines = explain(result, t)
  return (
    <section className="card">
      <div className="section-head">
        <h3>{t('x.title')}</h3>
        <span className="muted small">{t('x.sub')}</span>
      </div>
      <ul className="explain">
        {lines.map((l, i) => (
          <li key={i} className={l.tone}>
            <Icon name={ICON[l.tone]} size={16} />
            <span>{l.text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
