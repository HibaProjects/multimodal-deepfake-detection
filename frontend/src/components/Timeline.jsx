// The analysis laid out on the time of the video: face score of each checked frame,
// voice score of each 2-second piece, and the sound waveform. Click a frame to jump there.
import { AUDIO_SEGMENT_S } from '../services/api.js'
import { useT } from '../i18n/context.js'

const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`

export default function Timeline({ duration, frameScores, frameTimes, audioSegments, waveform, currentTime, onSeek, canSeek }) {
  const { t } = useT()
  const lastFrame = frameTimes?.length ? frameTimes[frameTimes.length - 1] + 0.5 : 0
  const total = Math.max(duration || 0, lastFrame, audioSegments.length * AUDIO_SEGMENT_S, waveform?.duration || 0, 1)
  const pos = (x) => `${Math.min(100, (x / total) * 100)}%`
  const times = frameTimes?.length === frameScores.length ? frameTimes : frameScores.map((_, i) => ((i + 0.5) * total) / frameScores.length)
  const ticks = Array.from({ length: 6 }, (_, i) => (i * total) / 5)
  const top = frameScores.length ? frameScores.indexOf(Math.max(...frameScores)) : -1

  return (
    <section className="card timeline-card">
      <div className="section-head">
        <h3>{t('tl.title')}</h3>
        <span className="muted small">{canSeek ? t('tl.click') : t('tl.scores')}</span>
      </div>

      <div className="timeline">
        {frameScores.length > 0 && (
          <div className="tl-row">
            <span className="tl-label">{t('tl.face')}</span>
            <div className="tl-track faces">
              <div className="tl-mid" />
              {frameScores.map((s, i) => {
                const label = t('tl.frame', { i: i + 1, t: times[i].toFixed(1), p: Math.round(s * 100) })
                return (
                  <button
                    key={i}
                    className={`tl-frame ${s >= 0.5 ? 'fake' : 'real'}${i === top ? ' top' : ''}`}
                    style={{ left: `clamp(0px, calc(${pos(times[i])} - 6px), calc(100% - 12px))`, height: `${Math.max(6, s * 100)}%` }}
                    title={label}
                    aria-label={label}
                    onClick={() => canSeek && onSeek(times[i])}
                    disabled={!canSeek}
                  />
                )
              })}
            </div>
          </div>
        )}

        {(audioSegments.length > 0 || waveform) && (
          <div className="tl-row">
            <span className="tl-label">{t('tl.voice')}</span>
            <div className="tl-track voice">
              {waveform && (
                <div className="waveform" aria-hidden="true">
                  {waveform.values.map((v, i) => (
                    <span key={i} style={{ left: `${(i / waveform.values.length) * ((waveform.duration / total) * 100)}%`, height: `${Math.max(4, v * 100)}%` }} />
                  ))}
                </div>
              )}
              {audioSegments.map((s, i) => (
                <span
                  key={i}
                  className={`tl-seg ${s >= 0.5 ? 'fake' : 'real'}`}
                  style={{ left: pos(i * AUDIO_SEGMENT_S), width: `calc(${(AUDIO_SEGMENT_S / total) * 100}% - 2px)`, opacity: 0.25 + 0.6 * Math.abs(s - 0.5) * 2 }}
                  title={t('tl.piece', { i: i + 1, p: Math.round(s * 100) })}
                />
              ))}
            </div>
          </div>
        )}

        <div className="tl-axis">
          <span className="tl-label" />
          <div className="tl-ticks">
            {ticks.map((x, i) => <span key={i} style={{ left: pos(x) }}>{fmt(x)}</span>)}
          </div>
        </div>
        {canSeek && currentTime > 0 && <div className="tl-playhead" style={{ '--x': Math.min(1, currentTime / total) }} />}
      </div>

      <div className="legend">
        <span><i className="sw real" /> {t('tl.real')}</span>
        <span><i className="sw fake" /> {t('tl.fake')}</span>
        <span><i className="sw line" /> {t('tl.line')}</span>
        {audioSegments.length > 0 && <span className="muted">{t('tl.note')}</span>}
      </div>
    </section>
  )
}
