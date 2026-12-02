export function sanitizeBaseName(value: string) {
  let name = value.normalize('NFC').replace(/[\x00-\x1f\x7f\\/:*?"<>|]/g, '-').trim().replace(/[. ]+$/g, '')
  if (!name || /^\.+$/.test(name)) name = 'icon'
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) name = `_${name}`
  let result = ''
  for (const char of name) {
    if (new TextEncoder().encode(result + char).length > 180) break
    result += char
  }
  return result.replace(/[. ]+$/g, '') || 'icon'
}

export function uniqueFilename(name: string, used: Set<string>) {
  const dot = name.lastIndexOf('.')
  const base = sanitizeBaseName(dot > 0 ? name.slice(0, dot) : name)
  const extension = dot > 0 ? name.slice(dot).replace(/[^.a-zA-Z0-9_-]/g, '') : ''
  let candidate = base + extension
  let suffix = 2
  while (used.has(candidate.normalize('NFC').toLowerCase())) candidate = `${base} (${suffix++})${extension}`
  used.add(candidate.normalize('NFC').toLowerCase())
  return candidate
}
