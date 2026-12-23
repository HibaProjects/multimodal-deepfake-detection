import Icon from './Icon.jsx'
import { explain } from '../services/explain.js'
import { fusionText, partLabel, partNote } from '../services/describe.js'
import { useT } from '../i18n/context.js'

export default function ReportActions({ result }) {
  const { t, lang } = useT()
  const download = () => {
    const report = {
      app: 'Deepfake Detector (Master 1 project)',
      language: lang,
      date: result.date,
      file: result.fileName,
      verdict: result.verdict,
      overall_fake_score: result.pFake,
      fusion: fusionText(t, result.fusion),
      parts: result.parts.map((p) => ({ part: p.key, fake_score: p.pFake, label: partLabel(t, p), note: partNote(t, p) })),
      explanation: explain(result, t).map((l) => l.text),
      backend_answers: result.raw,
    }
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `report_${(result.fileName || 'file').replace(/\.[^.]+$/, '')}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <div className="report-actions no-print">
      <button className="btn ghost small" onClick={() => window.print()}>
        <Icon name="print" size={16} /> {t('r.pdf')}
      </button>
      <button className="btn ghost small" onClick={download}>
        <Icon name="download" size={16} /> {t('r.json')}
      </button>
    </div>
  )
}
