// Keeps the last analyses in this browser only (nothing is sent anywhere).
const KEY = 'deepfake-detector-history-v2'
const MAX = 12

export function loadHistory() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function saveToHistory(result, thumb) {
  const entry = { ...result, thumb: thumb || result.faceCrops?.[0] || '', faceCrops: [], heatmaps: [], raw: undefined }
  const list = [entry, ...loadHistory().filter((r) => r.id !== result.id)].slice(0, MAX)
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // storage full or blocked: try again without pictures
    try {
      localStorage.setItem(KEY, JSON.stringify(list.map((r) => ({ ...r, thumb: '' }))))
    } catch {
      /* history is only a convenience */
    }
  }
  return list
}

export function clearHistory() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
  return []
}
