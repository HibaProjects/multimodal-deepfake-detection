import { useRef, useState } from 'react'
import { ACCEPTED_TYPES, MAX_MB, detectModality } from '../services/api.js'
import { useT } from '../i18n/context.js'
import Icon from './Icon.jsx'

const KIND_ICON = { video: 'play', audio: 'voice', image: 'image' }

export default function UploadBox({ file, onFile, disabled, scanning }) {
  const { t } = useT()
  const input = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [warning, setWarning] = useState('')

  const pick = (f) => {
    if (!f) return
    if (!detectModality(f)) return setWarning(t('up.unsupported'))
    if (f.size > MAX_MB * 1024 * 1024) return setWarning(t('up.toobig', { mb: MAX_MB }))
    setWarning('')
    onFile(f)
  }
  const kind = detectModality(file)

  return (
    <div>
      <div
        className={`dropzone${dragging ? ' dragging' : ''}${disabled ? ' disabled' : ''}${file ? ' has-file' : ''}${scanning ? ' scanning' : ''}`}
        onClick={() => !disabled && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          if (!disabled) pick(e.dataTransfer.files?.[0])
        }}
        role="button"
        tabIndex={0}
        aria-disabled={disabled}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !disabled && input.current?.click()}
      >
        <input ref={input} type="file" accept={ACCEPTED_TYPES} hidden onChange={(e) => pick(e.target.files?.[0])} />
        <div className="dropzone-icon">
          <Icon name={file ? KIND_ICON[kind] : 'upload'} size={26} />
        </div>
        {file ? (
          <>
            <strong className="file-name">{file.name}</strong>
            <span className="muted small">
              {t(`kind.${kind}`)} · {(file.size / 1024 / 1024).toFixed(1)} MB · {disabled ? t('up.busy') : t('up.change')}
            </span>
          </>
        ) : (
          <>
            <strong>{t('up.drop')}</strong>
            <span className="muted small">{t('up.types', { mb: MAX_MB })}</span>
            <div className="chips">
              <span className="chip"><Icon name="face" size={14} /> {t('up.chip.face')}</span>
              <span className="chip"><Icon name="voice" size={14} /> {t('up.chip.voice')}</span>
              <span className="chip"><Icon name="fusion" size={14} /> {t('up.chip.fusion')}</span>
            </div>
          </>
        )}
      </div>
      {warning && <p className="warning"><Icon name="warn" size={16} /> {warning}</p>}
    </div>
  )
}
