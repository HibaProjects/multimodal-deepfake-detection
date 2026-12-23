// Writes a short, plain-language explanation of a result (like a small forensic report).
// It only describes what the models measured; it never claims more than that.
import { fusionText, partLabel } from './describe.js'

export function confidenceTier(p) {
  if (typeof p !== 'number') return 'none'
  if (p >= 0.85) return 'strong-fake'
  if (p >= 0.5) return 'fake'
  if (p >= 0.15) return 'real'
  return 'strong-real'
}

function spread(values) {
  if (values.length < 2) return 0
  const m = values.reduce((s, x) => s + x, 0) / values.length
  return Math.sqrt(values.reduce((s, x) => s + (x - m) ** 2, 0) / values.length)
}

const pc = (p) => Math.round(p * 100)

export function explain(result, t) {
  const lines = []
  const { parts, frameScores, frameTimes, audioSegments, verdict, pFake, fusion, modality, heatmaps = [] } = result
  const face = parts.find((p) => p.key === 'video')
  const voice = parts.find((p) => p.key === 'audio')

  if (typeof pFake === 'number') {
    const how = fusionText(t, fusion)
    lines.push({
      tone: verdict === 'FAKE' ? 'fake' : verdict === 'REAL' ? 'real' : 'neutral',
      text: t('x.overall', { tier: t(`tier.${confidenceTier(pFake)}`), p: pc(pFake), from: how ? t('x.from', { text: how }) : '' }),
    })
  } else {
    lines.push({ tone: 'neutral', text: t('x.noscore') })
  }

  if (face?.status === 'ok' && frameScores.length) {
    const k = frameScores.filter((s) => s >= 0.5).length
    const top = frameScores.indexOf(Math.max(...frameScores))
    const when = frameTimes?.[top] !== undefined ? t('x.at', { t: frameTimes[top].toFixed(1) }) : ''
    lines.push({
      tone: k > frameScores.length / 2 ? 'fake' : 'real',
      text: t('x.face', { k, n: frameScores.length, i: top + 1, t: when, p: pc(frameScores[top]) }),
    })
    lines.push({ tone: 'neutral', text: t(spread(frameScores) < 0.1 ? 'x.steady' : 'x.spread') })
    if (heatmaps.length && k > 0) lines.push({ tone: 'neutral', text: t('x.heat') })
  } else if (face) {
    lines.push({ tone: 'neutral', text: t('x.face.none', { label: partLabel(t, face).toLowerCase() }) })
  }

  if (voice?.status === 'ok') {
    const k = audioSegments.filter((s) => s >= 0.5).length
    lines.push({
      tone: voice.pFake >= 0.5 ? 'fake' : 'real',
      text: t('x.voice', { label: partLabel(t, voice).toLowerCase(), k, n: audioSegments.length }),
    })
  } else if (voice) {
    lines.push({ tone: 'neutral', text: t('x.voice.none', { label: partLabel(t, voice).toLowerCase() }) })
  }

  if (face?.status === 'ok' && voice?.status === 'ok') {
    const agree = face.pFake >= 0.5 === voice.pFake >= 0.5
    lines.push({ tone: agree ? 'neutral' : 'fake', text: t(agree ? 'x.agree' : 'x.disagree') })
  }

  if (modality === 'video') lines.push({ tone: 'neutral', text: t('x.limit') })
  lines.push({ tone: 'neutral', text: t('x.proof') })
  return lines
}
