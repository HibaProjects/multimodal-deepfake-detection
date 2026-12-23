// Talks to the two backends:
//   video backend (faces)  -> http://localhost:8001  POST /analyze/video
//   audio backend (voice)  -> http://localhost:8000  POST /analyze/audio
// A video is sent to BOTH at the same time and the two scores are combined (late fusion).

export const VIDEO_URL = import.meta.env.VITE_VIDEO_URL || 'http://localhost:8001'
export const AUDIO_URL = import.meta.env.VITE_AUDIO_URL || 'http://localhost:8000'
export const IMAGE_URL = import.meta.env.VITE_IMAGE_URL || '' // image model: not connected yet

// Late fusion weights (team plan): 60% face, 40% voice
export const VIDEO_WEIGHT = 0.6
export const AUDIO_WEIGHT = 0.4

// The audio model has its own thresholds (audio backend: REAL below 0.05, FAKE from 0.30).
// To put both scores on the same 0-1 scale with the line at 0.5, the audio score is rescaled
// so that 0.30 becomes 0.50:  0 -> 0, 0.30 -> 0.50, 1 -> 1.
export const AUDIO_FAKE_ABOVE = 0.3
export const AUDIO_REAL_BELOW = 0.05
export const AUDIO_SEGMENT_S = 2 // the audio model scores 2-second pieces
export const AUDIO_MAX_S = 60 // the audio backend listens to the first 60 s

export const MAX_MB = 200
export const ACCEPTED_TYPES = 'image/*,video/*,audio/*,.mp4,.mov,.avi,.mkv,.webm,.m4v,.wav,.mp3,.flac,.m4a,.ogg,.aac'

// Which model should look at the file
export function detectModality(file) {
  if (!file) return null
  const type = file.type || ''
  const name = file.name.toLowerCase()
  if (type.startsWith('image/') || /\.(jpe?g|png|webp|bmp)$/.test(name)) return 'image'
  if (type.startsWith('video/') || /\.(mp4|mov|avi|mkv|webm|m4v)$/.test(name)) return 'video'
  if (type.startsWith('audio/') || /\.(wav|mp3|flac|m4a|ogg|aac)$/.test(name)) return 'audio'
  return null
}

async function ping(url) {
  try {
    const res = await fetch(url + '/health')
    if (!res.ok) return null
    return await res.json().catch(() => ({}))
  } catch {
    return null
  }
}

// { video: {...health} | null, audio: {...health} | null }
export async function checkHealth() {
  const [video, audio] = await Promise.all([ping(VIDEO_URL), ping(AUDIO_URL)])
  return { video, audio }
}

// An error that the pages can translate: key + values, with an English message as fallback
export class AppError extends Error {
  constructor(key, vars, message) {
    super(message || key)
    this.key = key
    this.vars = vars
  }
}

async function post(url, file, label) {
  const form = new FormData()
  form.append('file', file)
  let res
  try {
    res = await fetch(url, { method: 'POST', body: form })
  } catch {
    throw new AppError('err.unreachable', { label, url: url.split('?')[0] }, `The ${label} backend is not reachable (${url}). Is it running?`)
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const detail = typeof body.detail === 'string' ? body.detail : `answered ${res.status}`
    throw new AppError('err.backend', { label, detail }, `${label} backend: ${detail}`)
  }
  return body
}

// onStep(name, state): name = 'video' | 'audio' | 'image', state = 'running' | 'done' | 'error'
export async function analyzeFile(file, onStep = () => {}) {
  const modality = detectModality(file)
  if (!modality) throw new AppError('err.type', {}, 'This file type is not supported. Use an image, a video or an audio file.')

  const started = performance.now()
  const track = async (name, promise) => {
    onStep(name, 'running')
    try {
      const value = await promise
      onStep(name, 'done')
      return value
    } catch (e) {
      onStep(name, 'error')
      throw e
    }
  }

  if (modality === 'image') {
    if (!IMAGE_URL) throw new AppError('err.image', {}, 'The image model is not connected yet. Try a video or an audio file.')
    const image = await track('image', post(IMAGE_URL + '/analyze/image', file, 'image'))
    return buildResult({ modality, image, started, fileName: file.name })
  }

  if (modality === 'audio') {
    const audio = await track('audio', post(AUDIO_URL + '/analyze/audio', file, 'audio'))
    return buildResult({ modality, audio, started, fileName: file.name })
  }

  // video: faces and voice at the same time
  const [v, a] = await Promise.allSettled([
    track('video', post(VIDEO_URL + '/analyze/video?crops=112&heatmaps=112', file, 'video')),
    track('audio', post(AUDIO_URL + '/analyze/audio', file, 'audio')),
  ])
  if (v.status === 'rejected' && a.status === 'rejected') {
    throw new AppError('err.both', {}, `${v.reason.message} ${a.reason.message}`)
  }
  return buildResult({
    modality,
    video: v.status === 'fulfilled' ? v.value : null,
    videoError: v.status === 'rejected' ? v.reason : '',
    audio: a.status === 'fulfilled' ? a.value : null,
    audioError: a.status === 'rejected' ? a.reason : '',
    started,
    fileName: file.name,
  })
}

// ----------------------------------------------------------------------------
// Turning the backend answers into one object for the pages
// ----------------------------------------------------------------------------

export function rescaleAudio(p) {
  if (typeof p !== 'number') return null
  return p < AUDIO_FAKE_ABOVE ? (p / AUDIO_FAKE_ABOVE) * 0.5 : 0.5 + ((p - AUDIO_FAKE_ABOVE) / (1 - AUDIO_FAKE_ABOVE)) * 0.5
}

const errorReason = (e) => (e ? { key: e.key || '', vars: e.vars || {}, text: e.message || String(e) } : '')

// Parts keep the backend codes; the pages turn them into words (English or French).
function videoPart(raw, error) {
  if (!raw) return { key: 'video', pFake: null, status: 'error', verdict: '', reason: errorReason(error) }
  const p = typeof raw.p_fake_mean === 'number' ? raw.p_fake_mean : null
  return {
    key: 'video',
    pFake: p,
    status: p === null ? 'empty' : 'ok',
    verdict: raw.verdict,
    reason: p === null ? raw.reason || '' : '',
    faces: raw.faces,
    frames: raw.frames,
    maxFaces: raw.max_faces_in_a_frame,
  }
}

function audioPart(raw, error) {
  if (!raw) return { key: 'audio', pFake: null, status: 'error', verdict: '', reason: errorReason(error) }
  const p = typeof raw.p_fake_moyenne === 'number' ? raw.p_fake_moyenne : null
  // keep only short reasons, not the long ffmpeg error when a video has no sound
  const reason = p === null && raw.verdict !== "PAS D'AUDIO" && raw.raison && raw.raison.length < 80 ? raw.raison : ''
  return {
    key: 'audio',
    pFake: rescaleAudio(p),
    rawP: p,
    status: p === null ? 'empty' : 'ok',
    verdict: raw.verdict,
    reason,
    segments: raw.segments,
  }
}

export function buildResult({ modality, video = null, videoError = '', audio = null, audioError = '', image = null, started, fileName = '' }) {
  const parts = []
  if (modality === 'video') parts.push(videoPart(video, videoError))
  if (modality === 'video' || modality === 'audio') parts.push(audioPart(audio, audioError))
  if (modality === 'image') {
    const p = typeof image?.p_fake === 'number' ? image.p_fake : null
    parts.push({ key: 'image', pFake: p, status: p === null ? 'empty' : 'ok', verdict: image?.verdict || '', reason: '' })
  }

  const v = parts.find((x) => x.key === 'video')
  const a = parts.find((x) => x.key === 'audio')
  let pFake = null
  let fusion = null // { type: 'mix' | 'override' | 'face' | 'voice', part, fused }
  let fused = null

  if (modality === 'video') {
    const hasV = typeof v?.pFake === 'number'
    const hasA = typeof a?.pFake === 'number'
    if (hasV && hasA) {
      fused = VIDEO_WEIGHT * v.pFake + AUDIO_WEIGHT * a.pFake
      pFake = fused
      fusion = { type: 'mix' }
      // A video is fake if its face OR its voice is fake (e.g. a real face with a cloned voice).
      // If one part alone is clearly fake but the weighted mix stays under 50%, that part decides.
      const worst = v.pFake >= a.pFake ? v : a
      if (fused < 0.5 && worst.pFake >= 0.5) {
        pFake = worst.pFake
        fusion = { type: 'override', part: worst.key, fused }
      }
    } else if (hasV) {
      pFake = v.pFake
      fusion = { type: 'face' }
    } else if (hasA) {
      pFake = a.pFake
      fusion = { type: 'voice' }
    }
  } else {
    pFake = parts[0].pFake
  }

  let verdict = 'UNKNOWN'
  if (typeof pFake === 'number') verdict = pFake >= 0.5 ? 'FAKE' : 'REAL'
  // the audio model can say "uncertain" on its own
  if (modality === 'audio' && audio?.verdict === 'INCERTAIN') verdict = 'UNCERTAIN'

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: new Date().toISOString(),
    fileName,
    modality,
    verdict,
    pFake,
    fused,
    fusion,
    parts,
    frameScores: video?.probs_frames || [],
    frameTimes: video?.times_s || null,
    faceCrops: video?.face_crops || [],
    heatmaps: video?.face_heatmaps || [],
    audioSegments: (audio?.probs_segments || []).map(rescaleAudio),
    seconds: started ? (performance.now() - started) / 1000 : null,
    example: false,
    // the face pictures are shown in the gallery; keep them out of the raw answer
    raw: { video: video ? { ...video, face_crops: video.face_crops ? `${video.face_crops.length} pictures` : undefined, face_heatmaps: video.face_heatmaps ? `${video.face_heatmaps.length} pictures` : undefined } : null, audio, image },
  }
}

// A clearly labelled example, to show the layout when the backends are not running
export function exampleResult() {
  const frames = [0.82, 0.88, 0.93, 0.95, 0.9, 0.87, 0.94, 0.96, 0.89, 0.92, 0.9, 0.93, 0.91, 0.88, 0.95, 0.9]
  const result = buildResult({
    modality: 'video',
    fileName: 'example.mp4',
    video: {
      verdict: 'FAKE',
      p_fake_mean: 0.91,
      probs_frames: frames,
      times_s: frames.map((_, i) => +(i * 0.6).toFixed(2)),
      frames: 16,
      faces: 16,
      max_faces_in_a_frame: 1,
    },
    audio: { verdict: 'FAKE', p_fake_moyenne: 0.62, segments: 5, probs_segments: [0.55, 0.7, 0.66, 0.58, 0.61] },
  })
  return { ...result, seconds: 1.4, example: true }
}
