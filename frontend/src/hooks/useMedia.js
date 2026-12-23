import { useEffect, useMemo, useState } from 'react'

// A blob URL for the chosen file, freed when the file changes
export function useObjectUrl(file) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : ''), [file])
  useEffect(() => () => url && URL.revokeObjectURL(url), [url])
  return url
}

function seek(video, t) {
  return new Promise((resolve, reject) => {
    const done = () => {
      video.removeEventListener('seeked', done)
      resolve()
    }
    video.addEventListener('seeked', done)
    video.addEventListener('error', () => reject(new Error('video error')), { once: true })
    video.currentTime = Math.max(0, t)
  })
}

// Small pictures of the video at the given times (in seconds), taken in the browser.
// Returns an array of data URLs (or '' when a picture could not be taken).
export function useFrameThumbs(url, times, width = 220) {
  const [state, setState] = useState({ id: '', list: [] })
  const key = times ? times.join(',') : ''
  const id = `${url}|${key}|${width}`

  useEffect(() => {
    if (!url || !key) return undefined
    let cancelled = false
    const list = key.split(',').map(Number)
    const video = document.createElement('video')
    video.muted = true
    video.preload = 'auto'
    video.playsInline = true
    video.src = url

    const grab = async () => {
      await new Promise((resolve, reject) => {
        video.addEventListener('loadeddata', resolve, { once: true })
        video.addEventListener('error', reject, { once: true })
      })
      const canvas = document.createElement('canvas')
      const ratio = video.videoHeight / video.videoWidth || 0.5625
      canvas.width = width
      canvas.height = Math.round(width * ratio)
      const ctx = canvas.getContext('2d')
      const out = []
      for (const t of list) {
        if (cancelled) return
        try {
          await seek(video, Math.min(t, (video.duration || t) - 0.05))
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          out.push(canvas.toDataURL('image/jpeg', 0.72))
        } catch {
          out.push('')
        }
        if (!cancelled) setState({ id, list: [...out] })
      }
    }
    grab().catch(() => {})
    return () => {
      cancelled = true
      video.removeAttribute('src')
      video.load()
    }
  }, [url, key, width, id])

  return state.id === id ? state.list : []
}

// The loudness of the sound track, as `bars` numbers between 0 and 1 (for a waveform).
// Decoded in the browser; returns null if the browser cannot read the sound.
export function useWaveform(file, bars = 160) {
  const [peaks, setPeaks] = useState(null)

  useEffect(() => {
    if (!file || file.size > 120 * 1024 * 1024) return undefined
    let cancelled = false
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return undefined
    const ctx = new Ctx()
    file
      .arrayBuffer()
      .then((buf) => ctx.decodeAudioData(buf))
      .then((audio) => {
        if (cancelled) return
        const data = audio.getChannelData(0)
        const step = Math.max(1, Math.floor(data.length / bars))
        const out = []
        for (let i = 0; i < bars; i++) {
          let max = 0
          for (let j = i * step; j < Math.min(data.length, (i + 1) * step); j += 8) max = Math.max(max, Math.abs(data[j]))
          out.push(max)
        }
        const top = Math.max(...out, 1e-6)
        setPeaks({ values: out.map((x) => x / top), duration: audio.duration })
      })
      .catch(() => !cancelled && setPeaks(null))
      .finally(() => ctx.close?.().catch(() => {}))
    return () => {
      cancelled = true
      setPeaks(null)
    }
  }, [file, bars])

  return peaks
}
