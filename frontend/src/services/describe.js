// Turns the codes of a result into words, in the chosen language.

export function reasonText(t, r) {
  if (!r) return ''
  if (typeof r === 'string') return r
  return r.key ? t(r.key, r.vars) : r.text || ''
}
export function partName(t, part) {
  return t(`p.${part.key}`)
}

export function partLabel(t, part) {
  if (part.status === 'error') return t('p.na')
  const key = `${part.key === 'video' ? 'pv' : part.key === 'audio' ? 'pa' : 'pi'}.${part.verdict}`
  const text = t(key)
  return text === key ? part.verdict || t('p.na') : text
}

export function partNote(t, part) {
  if (part.status !== 'ok') return reasonText(t, part.reason)
  if (part.key === 'video') {
    const base = t('p.faces', { faces: part.faces, frames: part.frames })
    return part.maxFaces > 1 ? `${base} · ${t('p.multi', { n: part.maxFaces })}` : base
  }
  if (part.key === 'audio') {
    return `${t('p.pieces', { n: part.segments })} · ${t('p.raw', { p: (part.rawP * 100).toFixed(1) })}`
  }
  return ''
}

export function fusionText(t, fusion) {
  if (!fusion) return ''
  if (fusion.type === 'mix') return t('fusion.mix', { v: 60, a: 40 })
  if (fusion.type === 'override')
    return t('fusion.override', { part: t(fusion.part === 'video' ? 'part.face' : 'part.voice'), n: Math.round(fusion.fused * 100) })
  return t(`fusion.${fusion.type}`)
}
