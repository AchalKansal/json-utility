const xmlEscape = (str) =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

const sanitizeTag = (name) =>
  String(name).replace(/[^a-zA-Z0-9_-]/g, '_') || 'item'

export function jsonToXml(obj, rootName = 'root') {
  function toXml(val, tag) {
    const t = sanitizeTag(tag)
    if (val === null) return `<${t}></${t}>`
    if (typeof val !== 'object') return `<${t}>${xmlEscape(val)}</${t}>`
    if (Array.isArray(val)) {
      return val.map((item) => toXml(item, tag)).join('')
    }
    const inner = Object.entries(val)
      .map(([k, v]) => toXml(v, k))
      .join('')
    return `<${t}>${inner}</${t}>`
  }
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + toXml(obj, rootName)
}

export function jsonToYaml(obj, indent = 2) {
  const indentStr = ' '.repeat(indent)

  function escapeStr(s) {
    const str = String(s)
    if (/[:{}\[\],&*#?|\-<>=!%@`]/.test(str) || str.includes("'") || str.includes('"') || str === '') {
      return '"' + str.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"'
    }
    return str
  }

  function toYaml(val, depth) {
    const pad = indentStr.repeat(depth)
    if (val === null) return 'null'
    if (typeof val === 'boolean') return val ? 'true' : 'false'
    if (typeof val === 'number') return JSON.stringify(val)
    if (typeof val === 'string') return escapeStr(val)
    if (Array.isArray(val)) {
      if (val.length === 0) return '[]'
      return val
        .map((item) => {
          const v = toYaml(item, depth + 1)
          if (typeof item === 'object' && item !== null) {
            return pad + '-\n' + v
          }
          return pad + '- ' + v
        })
        .join('\n')
    }
    return Object.entries(val)
      .map(([k, v]) => {
        const key = /^[\w\-]+$/.test(k) ? k : escapeStr(k)
        const valStr = toYaml(v, depth + 1)
        const needsNewline =
          (typeof v === 'object' && v !== null && Object.keys(v).length > 0) ||
          (Array.isArray(v) && v.length > 0)
        return pad + key + ':' + (needsNewline ? '\n' + valStr : ' ' + valStr)
      })
      .join('\n')
  }

  return toYaml(obj, 0)
}

function flattenObject(obj, prefix = '') {
  const result = {}
  if (obj === null || typeof obj !== 'object') {
    return { [prefix || 'value']: obj }
  }
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (v === null || typeof v !== 'object') {
      result[key] = v
    } else if (Array.isArray(v) && v.every((x) => typeof x !== 'object' || x === null)) {
      result[key] = v.join('; ')
    } else if (typeof v === 'object') {
      Object.assign(result, flattenObject(v, key))
    }
  }
  return result
}

export function jsonToCsv(obj) {
  const rows = []
  if (Array.isArray(obj)) {
    for (const item of obj) {
      rows.push(typeof item === 'object' && item !== null ? flattenObject(item) : { value: item })
    }
  } else if (obj !== null && typeof obj === 'object') {
    rows.push(flattenObject(obj))
  }
  if (rows.length === 0) return ''

  const allKeys = [...new Set(rows.flatMap((r) => Object.keys(r)))].sort()
  const escapeCsv = (v) => {
    const s = String(v ?? '')
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"'
    return s
  }
  return (
    allKeys.map(escapeCsv).join(',') +
    '\n' +
    rows.map((r) => allKeys.map((k) => escapeCsv(r[k] ?? '')).join(',')).join('\n')
  )
}
