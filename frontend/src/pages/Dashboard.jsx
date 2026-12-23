import { useEffect, useRef, useState } from 'react'
import UploadBox from '../components/UploadBox.jsx'
import AnalysisProgress from '../components/AnalysisProgress.jsx'
import Verdict from '../components/Verdict.jsx'
import PartCards from '../components/PartCards.jsx'
import Timeline from '../components/Timeline.jsx'
import FrameGallery from '../components/FrameGallery.jsx'
import Explanation from '../components/Explanation.jsx'
import ReportActions from '../components/ReportActions.jsx'
import HistoryPanel from '../components/HistoryPanel.jsx'
import Icon from '../components/Icon.jsx'
import { useAnalysis, useElapsed } from '../hooks/useAnalysis.js'
import { useFrameThumbs, useObjectUrl, useWaveform } from '../hooks/useMedia.js'
import { AUDIO_URL, VIDEO_URL, detectModality } from '../services/api.js'
import { clearHistory, loadHistory, saveToHistory } from '../services/history.js'
import { useT } from '../i18n/context.js'

const COVER_TIME = [0.4]

// JSON with number lists on one line, so it stays short
const compactJson = (o) => JSON.stringify(o, null, 2).replace(/\[\s*([-\d.e,\s]+?)\s*\]/g, (_, inner) => `[${inner.replace(/\s+/g, ' ')}]`)

export default function Dashboard({ online }) {
  const { t } = useT()
  const [file, setFile] = useState(null)
  const [history, setHistory] = useState(loadHistory)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [unplayable, setUnplayable] = useState(false)
  const { status, result, error, steps, run, show, showExample, reset } = useAnalysis()
  const elapsed = useElapsed(status === 'loading')
  const media = useRef(null)

  const kind = detectModality(file)
  const url = useObjectUrl(file)
  const cover = useFrameThumbs(kind === 'video' ? url : '', kind === 'video' ? COVER_TIME : null, 160)
  const fromThisFile = !!(result && file && result.fileName === file.name && !result.example)
  const needThumbs = fromThisFile && kind === 'video' && !result.faceCrops?.length && !unplayable
  const thumbs = useFrameThumbs(needThumbs ? url : '', needThumbs ? result.frameTimes : null)
  const waveform = useWaveform(kind === 'video' || kind === 'audio' ? file : null)
  const coverRef = useRef('')
  useEffect(() => {
    coverRef.current = cover[0] || ''
  }, [cover])

  const chooseFile = (f) => {
    setFile(f)
    setCurrentTime(0)
    setDuration(0)
    setUnplayable(false)
    reset()
  }

  const analyse = async () => {
    const r = await run(file)
    if (r) setHistory(saveToHistory(r, coverRef.current))
  }

  const seek = (t) => {
    const el = media.current
    if (!el) return
    el.currentTime = t
    el.pause()
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  const openFromHistory = (r) => {
    setFile(null)
    show({ ...r, raw: r.raw || { note: t('h.raw') } })
  }

  const missing = online && kind ? [kind === 'video' && !online.video && 'face', (kind === 'video' || kind === 'audio') && !online.audio && 'voice'].filter(Boolean) : []
  const canSeek = fromThisFile && (kind === 'video' || kind === 'audio') && !unplayable

  return (
    <div className="page wide">
      <div className="page-head">
        <div>
          <p className="eyebrow">{t('dash.eyebrow')}</p>
          <h1>{t('dash.title')}</h1>
          <p className="muted">{t('dash.lead')}</p>
        </div>
        <button className="btn ghost small no-print" onClick={showExample}>
          <Icon name="spark" size={16} /> {t('dash.example')}
        </button>
      </div>

      <div className="dashboard">
        <aside className="side no-print">
          <section className="card">
            <h2 className="card-title"><span className="num">1</span> {t('dash.file')}</h2>
            <UploadBox file={file} onFile={chooseFile} disabled={status === 'loading'} scanning={status === 'loading'} />
            {file && (
              <div className={`preview${status === 'loading' ? ' scanning' : ''}`}>
                {kind === 'video' && (
                  <video
                    ref={media}
                    src={url}
                    controls
                    playsInline
                    onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                    onLoadedMetadata={(e) => {
                      setDuration(e.currentTarget.duration)
                      // sound plays but no picture: the browser cannot decode this video format
                      if (!e.currentTarget.videoWidth) setUnplayable(true)
                    }}
                    onError={() => setUnplayable(true)}
                  />
                )}
                {kind === 'video' && unplayable && (
                  <p className="preview-note">{t('dash.unplayable')}</p>
                )}
                {kind === 'audio' && (
                  <audio ref={media} src={url} controls onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)} />
                )}
                {kind === 'image' && <img src={url} alt="Uploaded file" />}
                {status === 'loading' && <div className="preview-scan" aria-hidden="true" />}
              </div>
            )}
            <div className="actions">
              <button className="btn primary" disabled={!file || status === 'loading'} onClick={analyse}>
                {status === 'loading' ? t('dash.analysing') : <><Icon name="spark" size={18} /> {t('dash.analyse')}</>}
              </button>
              {file && status !== 'loading' && (
                <button className="btn ghost" onClick={() => chooseFile(null)}>{t('dash.clear')}</button>
              )}
            </div>
            {missing.length > 0 && (
              <p className="warning small">
                <Icon name="warn" size={16} />
                {t(missing.length > 1 ? 'dash.offline.many' : 'dash.offline', {
                  parts: missing.map((m) => t(`part.${m}`)).join(` ${t('dash.and')} `),
                  urls: [missing.includes('face') && VIDEO_URL, missing.includes('voice') && AUDIO_URL].filter(Boolean).join(', '),
                })}
              </p>
            )}
          </section>
          <HistoryPanel items={history} onOpen={openFromHistory} onClear={() => setHistory(clearHistory())} activeId={result?.id} />
        </aside>

        <section className="results" aria-live="polite">
          <h2 className="card-title no-print"><span className="num">2</span> {t('dash.result')}</h2>

          {status === 'idle' && (
            <div className="card empty">
              <div className="empty-visual" aria-hidden="true">
                <Icon name="face" size={30} />
                <Icon name="fusion" size={22} />
                <Icon name="voice" size={30} />
              </div>
              <h3>{t('dash.empty.title')}</h3>
              <ul className="empty-list">
                {[1, 2, 3, 4, 5].map((n) => (
                  <li key={n}><Icon name="check" size={16} /> {t(`dash.empty.${n}`)}</li>
                ))}
              </ul>
            </div>
          )}

          {status === 'loading' && <AnalysisProgress steps={steps} elapsed={elapsed} />}

          {status === 'error' && (
            <div className="card error-card">
              <h3><Icon name="warn" size={18} /> {t('dash.error.title')}</h3>
              <p>{error?.key ? t(error.key, error.vars) : error?.text}</p>
              <p className="muted small">{t('dash.error.hint')}</p>
            </div>
          )}

          {status === 'done' && result && (
            <div className="result-stack">
              <Verdict result={result} />
              <PartCards parts={result.parts} />
              {(result.frameScores.length > 0 || result.audioSegments.length > 0) && (
                <Timeline
                  duration={fromThisFile ? duration : 0}
                  frameScores={result.frameScores}
                  frameTimes={result.frameTimes}
                  audioSegments={result.audioSegments}
                  waveform={fromThisFile ? waveform : null}
                  currentTime={currentTime}
                  onSeek={seek}
                  canSeek={canSeek}
                />
              )}
              {result.frameScores.length > 0 && (fromThisFile || result.faceCrops?.length > 0) && (
                <FrameGallery key={result.id} crops={result.faceCrops} heatmaps={result.heatmaps} thumbs={thumbs} thumbsFailed={unplayable || !fromThisFile} frameScores={result.frameScores} frameTimes={result.frameTimes} onSeek={seek} canSeek={canSeek} />
              )}
              <Explanation result={result} />
              <div className="card">
                <details className="raw">
                  <summary>{t('dash.raw')}</summary>
                  <pre>{compactJson(result.raw)}</pre>
                </details>
              </div>
              <ReportActions result={result} />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
