import Icon from '../components/Icon.jsx'
import { useT } from '../i18n/context.js'

const VIDEO_METRICS = [
  { value: '96.0%', label: 'a.m.acc', sub: 'a.m.acc.s' },
  { value: '0.993', label: 'a.m.auc', sub: 'a.m.auc.s' },
  { value: '98.7%', label: 'FakeAVCeleb', sub: 'a.m.favc.s' },
  { value: '89.3%', label: 'Celeb-DF v2', sub: 'a.m.cdf.s' },
]
const AUDIO_METRICS = [
  { value: '0.998', label: 'a.m.for', sub: 'EER 1.8%' },
  { value: '0.973', label: 'a.m.asv', sub: 'a.m.asv.s' },
  { value: '0.9999', label: 'a.m.favcv', sub: 'a.m.favcv.s' },
]
// % of videos called FAKE, combined model vs the first FakeAVCeleb-only model (people never seen in training)
const EXTERNAL = [
  { name: 'a.r.cdfreal', kind: 'real', combined: 13, old: 75 },
  { name: 'a.r.ytreal', kind: 'real', combined: 7, old: 77 },
  { name: 'a.r.phone', kind: 'real', combined: 0, old: 0 },
  { name: 'a.r.cdffake', kind: 'fake', combined: 98, old: 100 },
]
// Same clips re-encoded: % of fakes still caught, % of real clips flagged (combined model, notebook 18)
const CODECS = [
  { name: 'a.c.original', caught: 95, alarm: 5 },
  { name: 'H.264 crf 18', caught: 30, alarm: 0 },
  { name: 'H.264 crf 23', caught: 5, alarm: 0 },
  { name: 'H.264 crf 28', caught: 0, alarm: 0 },
  { name: 'a.c.half', caught: 75, alarm: 8 },
  { name: 'VP9 300k', caught: 70, alarm: 3 },
  { name: 'MJPEG', caught: 90, alarm: 3 },
  { name: 'OpenCV mp4v', caught: 100, alarm: 10 },
]
const DATASETS = [
  { name: 'Celeb-DF v2', ref: 'Li et al., CVPR 2020', use: 'a.u.face' },
  { name: 'FakeAVCeleb v1.2', ref: 'Khalid et al., NeurIPS 2021', use: 'a.u.both' },
  { name: 'Fake-or-Real (FoR)', ref: 'Reimao & Tzerpos, 2019', use: 'a.u.voice' },
  { name: 'ASVspoof 2019 LA', ref: 'Wang et al., 2020', use: 'a.u.voice' },
]
const SECTIONS = ['pipeline', 'models', 'results', 'robustness', 'limits', 'data']

// keys that are not in the dictionary (model names like "MJPEG") come back unchanged
function Metric({ m, t }) {
  return (
    <div className="metric">
      <strong>{m.value}</strong>
      <span>{t(m.label)}</span>
      <small>{t(m.sub)}</small>
    </div>
  )
}

function HBar({ value, tone }) {
  return (
    <div className="hbar">
      <div className="hbar-track">
        <div className={`hbar-fill ${tone}`} style={{ width: `${Math.max(1, value)}%` }} />
      </div>
      <span>{value}%</span>
    </div>
  )
}

export default function About() {
  const { t } = useT()

  return (
    <div className="page narrow">
      <header className="about-head">
        <p className="eyebrow">{t('a.eyebrow')}</p>
        <h1>{t('a.title')}</h1>
        <p className="lead">{t('a.lead')}</p>
        <nav className="jump no-print" aria-label="On this page">
          {SECTIONS.map((id) => (
            <a key={id} href="#/about" onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }) }}>{t(`a.jump.${id}`)}</a>
          ))}
        </nav>
      </header>

      <section id="pipeline">
        <h2>{t('a.pipeline')}</h2>
        <div className="diagram">
          <div className="d-col"><div className="d-box in"><Icon name="play" size={16} /> {t('a.d.video')}</div></div>
          <div className="d-arrow" />
          <div className="d-col">
            <div className="d-box"><Icon name="face" size={16} /> {t('a.d.face')}<small>{t('a.d.face.s')}</small></div>
            <div className="d-box"><Icon name="voice" size={16} /> {t('a.d.voice')}<small>{t('a.d.voice.s')}</small></div>
          </div>
          <div className="d-arrow" />
          <div className="d-col"><div className="d-box fusion"><Icon name="fusion" size={16} /> {t('a.d.fusion')}<small>{t('a.d.fusion.s')}</small></div></div>
          <div className="d-arrow" />
          <div className="d-col"><div className="d-box out"><Icon name="check" size={16} /> {t('a.d.out')}</div></div>
        </div>
      </section>

      <section id="models">
        <h2>{t('a.models')}</h2>
        <div className="grid two">
          <article className="card model-card">
            <header><span className="part-icon"><Icon name="face" size={20} /></span><div><h3>{t('a.face.title')}</h3><span className="muted small">{t('a.face.sub')}</span></div></header>
            <div className="metrics">{VIDEO_METRICS.map((m) => <Metric key={m.label} m={m} t={t} />)}</div>
            <p className="muted small">{t('a.face.note')}</p>
          </article>
          <article className="card model-card">
            <header><span className="part-icon"><Icon name="voice" size={20} /></span><div><h3>{t('a.voice.title')}</h3><span className="muted small">{t('a.voice.sub')}</span></div></header>
            <div className="metrics">{AUDIO_METRICS.map((m) => <Metric key={m.label} m={m} t={t} />)}</div>
            <p className="muted small">{t('a.voice.note')}</p>
          </article>
        </div>
      </section>

      <section id="results">
        <h2>{t('a.results')}</h2>
        <div className="card">
          <div className="bars-head"><span /><span>{t('a.r.combined')}</span><span>{t('a.r.old')}</span></div>
          {EXTERNAL.map((r) => (
            <div key={r.name} className="bars-row">
              <span>{t(r.name)} <small className="muted">{t(r.kind === 'real' ? 'a.r.low' : 'a.r.high')}</small></span>
              <HBar value={r.combined} tone={r.kind === 'real' ? (r.combined > 20 ? 'fake' : 'real') : 'fake'} />
              <HBar value={r.old} tone="muted" />
            </div>
          ))}
          <p className="muted small">{t('a.r.note')}</p>
        </div>
      </section>

      <section id="robustness">
        <h2>{t('a.robust')}</h2>
        <div className="card">
          <div className="bars-head"><span>{t('a.c.as')}</span><span>{t('a.c.caught')}</span><span>{t('a.c.flagged')}</span></div>
          {CODECS.map((c) => (
            <div key={c.name} className="bars-row">
              <span>{t(c.name)}</span>
              <HBar value={c.caught} tone={c.caught >= 70 ? 'real' : 'fake'} />
              <HBar value={c.alarm} tone="muted" />
            </div>
          ))}
          <p className="muted small">{t('a.c.note')}</p>
        </div>
      </section>

      <section id="limits">
        <h2>{t('a.limits')}</h2>
        <ul className="limits">
          {[1, 2, 3, 4, 5, 6].map((n) => <li key={n}><Icon name="warn" size={16} /> {t(`a.l${n}`)}</li>)}
        </ul>
      </section>

      <section id="data">
        <h2>{t('a.data')}</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>{t('a.t.dataset')}</th><th>{t('a.t.ref')}</th><th>{t('a.t.use')}</th></tr></thead>
            <tbody>
              {DATASETS.map((d) => <tr key={d.name}><td><strong>{d.name}</strong></td><td>{d.ref}</td><td>{t(d.use)}</td></tr>)}
            </tbody>
          </table>
        </div>
        <p className="muted small">{t('a.data.note')}</p>
      </section>

      <section>
        <h2>{t('a.built')}</h2>
        <div className="tags">
          {['Python', 'PyTorch', 'OpenCV · YuNet', 'Grad-CAM', 'Hugging Face Transformers', 'FastAPI', 'React', 'Vite'].map((x) => <span key={x} className="tag">{x}</span>)}
        </div>
      </section>
    </div>
  )
}
