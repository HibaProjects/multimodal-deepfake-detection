import Icon from '../components/Icon.jsx'
import { useT } from '../i18n/context.js'

const CHECKS = [
  { icon: 'face', title: 'p.video', text: 'home.face.text', tag: 'EfficientNet-B0', stat: 'home.face.stat' },
  { icon: 'voice', title: 'p.audio', text: 'home.voice.text', tag: 'wav2vec 2.0', stat: 'home.voice.stat' },
  { icon: 'image', title: 'p.image', text: 'home.image.text', tagKey: 'home.image.tag', stat: 'home.image.stat' },
]
const STEPS = ['upload', 'face', 'voice', 'fusion', 'check']
const FEATURES = ['flame', 'clock', 'voice', 'info', 'print', 'shield']

function HeroVisual({ t }) {
  return (
    <div className="hero-visual" aria-hidden="true">
      <div className="hv-frame">
        <svg viewBox="0 0 200 220" className="hv-face">
          <ellipse cx="100" cy="98" rx="52" ry="64" />
          <path d="M52 200c8-34 30-48 48-48s40 14 48 48" />
          <circle cx="80" cy="90" r="3.5" className="hv-pt" />
          <circle cx="120" cy="90" r="3.5" className="hv-pt" />
          <circle cx="100" cy="112" r="3" className="hv-pt" />
          <path d="M84 132c10 7 22 7 32 0" />
          <path className="hv-mesh" d="M80 90 100 112 120 90M80 90l20 42 20-42M100 112v20" />
        </svg>
        <div className="hv-heat" />
        <span className="hv-corner tl" />
        <span className="hv-corner tr" />
        <span className="hv-corner bl" />
        <span className="hv-corner br" />
        <div className="hv-scan" />
      </div>
      <div className="hv-chip c1"><Icon name="face" size={14} /> {t('home.chip.face')}</div>
      <div className="hv-chip c2"><Icon name="voice" size={14} /> {t('home.chip.voice')}</div>
      <div className="hv-chip c3 real"><Icon name="check" size={14} /> {t('home.chip.real')}</div>
      <div className="hv-bars">
        {[12, 8, 15, 9, 6, 11, 7, 10, 14, 9, 5, 8, 12, 7, 9, 6].map((h, i) => (
          <span key={i} style={{ height: `${h + 6}px`, animationDelay: `${i * 0.08}s` }} />
        ))}
      </div>
    </div>
  )
}

export default function Home({ onNavigate }) {
  const { t } = useT()
  return (
    <div className="page">
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow light">{t('home.eyebrow')}</p>
          <h1>
            {t('home.title1')} <span className="accent">{t('home.title2')}</span>
          </h1>
          <p className="lead">{t('home.lead')}</p>
          <div className="hero-actions">
            <button className="btn primary big" onClick={() => onNavigate('dashboard')}>
              <Icon name="spark" size={18} /> {t('home.cta')}
            </button>
            <button className="btn ghost big on-dark" onClick={() => onNavigate('about')}>
              {t('home.how')} <Icon name="arrow" size={18} />
            </button>
          </div>
          <dl className="hero-stats">
            <div><dt>96%</dt><dd>{t('home.stat1')}</dd></div>
            <div><dt>0.99</dt><dd>{t('home.stat2')}</dd></div>
            <div><dt>~3 s</dt><dd>{t('home.stat3')}</dd></div>
          </dl>
        </div>
        <HeroVisual t={t} />
      </section>

      <section>
        <div className="section-title">
          <p className="eyebrow">{t('home.checks.eyebrow')}</p>
          <h2>{t('home.checks.title')}</h2>
        </div>
        <div className="grid three">
          {CHECKS.map((m) => (
            <article key={m.icon} className="card hover-card check-card">
              <div className="card-icon"><Icon name={m.icon} size={22} /></div>
              <h3>{t(m.title)}</h3>
              <p>{t(m.text)}</p>
              <div className="card-foot">
                <span className="tag">{m.tagKey ? t(m.tagKey) : m.tag}</span>
                <strong className="stat">{t(m.stat)}</strong>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section>
        <div className="section-title">
          <p className="eyebrow">{t('home.pipe.eyebrow')}</p>
          <h2>{t('home.pipe.title')}</h2>
        </div>
        <ol className="pipeline">
          {STEPS.map((icon, i) => (
            <li key={icon} className="card hover-card">
              <span className="step-number">{i + 1}</span>
              <div className="card-icon small"><Icon name={icon} size={18} /></div>
              <h3>{t(`home.step${i + 1}.t`)}</h3>
              <p className="muted small">{t(`home.step${i + 1}.d`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <div className="section-title">
          <p className="eyebrow">{t('home.feat.eyebrow')}</p>
          <h2>{t('home.feat.title')}</h2>
        </div>
        <div className="grid three">
          {FEATURES.map((icon, i) => (
            <article key={icon} className="card hover-card feature">
              <div className="card-icon small"><Icon name={icon} size={18} /></div>
              <div>
                <h3>{t(`home.f${i + 1}.t`)}</h3>
                <p className="muted">{t(`home.f${i + 1}.d`)}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="cta">
        <div>
          <h2>{t('home.band.title')}</h2>
          <p>{t('home.band.text')}</p>
        </div>
        <button className="btn primary big" onClick={() => onNavigate('dashboard')}>
          {t('home.band.cta')} <Icon name="arrow" size={18} />
        </button>
      </section>
    </div>
  )
}
