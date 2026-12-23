import { useState } from 'react'
import Icon from './Icon.jsx'
import { useT } from '../i18n/context.js'

// What the model saw: the face crops (or Grad-CAM heatmaps), most suspicious first.
// In heatmap mode, hover a picture to see the plain face. Click to jump to that moment.
export default function FrameGallery({ crops = [], heatmaps = [], thumbs = [], thumbsFailed, frameScores, frameTimes, onSeek, canSeek }) {
  const { t } = useT()
  const hasHeat = heatmaps.length === frameScores.length && heatmaps.length > 0
  const [mode, setMode] = useState('auto')
  if (!frameScores.length) return null

  const view = mode === 'auto' ? (hasHeat ? 'heat' : 'faces') : mode
  const useCrops = crops.length === frameScores.length
  const base = useCrops ? crops : thumbs
  const pics = view === 'heat' && hasHeat ? heatmaps : base
  const waiting = !useCrops && !thumbsFailed && thumbs.length < frameScores.length
  const order = frameScores.map((_, i) => i).sort((a, b) => frameScores[b] - frameScores[a]).slice(0, 8)
  const top = order[0]
  const at = (i) => (frameTimes?.[i] !== undefined ? ` · ${frameTimes[i].toFixed(1)} s` : '')
  const jump = (i) => canSeek && frameTimes?.[i] !== undefined && onSeek(frameTimes[i])
  const note = view === 'heat' && hasHeat ? t('g.note.heat') : useCrops ? t('g.note.crops') : t('g.note.frames')

  return (
    <section className="card gallery-card">
      <div className="section-head">
        <h3><Icon name={view === 'heat' ? 'flame' : 'face'} size={18} /> {t('g.title')}</h3>
        {hasHeat ? (
          <div className="segmented" role="group">
            <button className={view === 'faces' ? 'active' : ''} aria-pressed={view === 'faces'} onClick={() => setMode('faces')}>
              <Icon name="face" size={14} /> {t('g.faces')}
            </button>
            <button className={view === 'heat' ? 'active' : ''} aria-pressed={view === 'heat'} onClick={() => setMode('heat')}>
              <Icon name="flame" size={14} /> {t('g.heat')}
            </button>
          </div>
        ) : (
          <span className="muted small">{waiting ? t('g.pictures') : t('g.top', { n: order.length, total: frameScores.length })}</span>
        )}
      </div>

      {(useCrops || hasHeat) && pics[top] && (
        <div className={`focus ${frameScores[top] >= 0.5 ? 'fake' : 'real'}`}>
          <button className="focus-pic" onClick={() => jump(top)} disabled={!canSeek} aria-label={t('g.focus')}>
            <img src={pics[top]} alt="" />
            {view === 'heat' && base[top] && <img className="plain" src={base[top]} alt="" />}
          </button>
          <div className="focus-info">
            <span className="eyebrow">{t('g.focus')}</span>
            <strong className="focus-score">{Math.round(frameScores[top] * 100)}%</strong>
            <span className="muted">{t('g.focus.sub', { i: top + 1, t: at(top), p: Math.round(frameScores[top] * 100) })}</span>
            {view === 'heat' && hasHeat && (
              <div className="heat-scale" aria-hidden="true">
                <span>0</span><i /><span>{t('gauge.fake')}</span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className={`gallery${useCrops ? ' crops' : ''}`}>
        {order.map((i, rank) => {
          const s = frameScores[i]
          return (
            <button key={i} className={`thumb ${s >= 0.5 ? 'fake' : 'real'}`} onClick={() => jump(i)} disabled={!canSeek}>
              {pics[i] ? <img src={pics[i]} alt={`${i + 1}`} /> : <div className={waiting ? 'thumb-empty' : 'thumb-none'} />}
              {view === 'heat' && hasHeat && base[i] && <img className="plain" src={base[i]} alt="" />}
              <span className="thumb-score">{Math.round(s * 100)}%</span>
              {rank === 0 && <span className="thumb-badge">{t('g.badge')}</span>}
              <span className="thumb-time">#{i + 1}{at(i)}</span>
            </button>
          )
        })}
      </div>
      <p className="muted small">{note}</p>
    </section>
  )
}
