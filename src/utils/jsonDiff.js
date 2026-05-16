/**
 * Compare two JSON values and return a list of differences.
 * Each diff has: { path, type: 'added'|'removed'|'modified'|'unchanged', value, oldValue? }
 */

function isPrimitive(val) {
  return val === null || typeof val !== 'object'
}

function comparePrimitive(path, a, b) {
  const aUndef = a === undefined
  const bUndef = b === undefined
  if (aUndef && bUndef) return []
  if (aUndef) return [{ path, type: 'added', value: b }]
  if (bUndef) return [{ path, type: 'removed', oldValue: a }]
  const same = a === b || (Number.isNaN(a) && Number.isNaN(b))
  if (same) return [{ path, type: 'unchanged', value: a }]
  return [{ path, type: 'modified', oldValue: a, value: b }]
}

function compareArrays(path, a, b) {
  const diffs = []
  const maxLen = Math.max(a.length, b.length)
  for (let i = 0; i < maxLen; i++) {
    const subPath = path ? `${path}[${i}]` : `[${i}]`
    const aVal = a[i]
    const bVal = b[i]
    if (i >= a.length) {
      diffs.push({ path: subPath, type: 'added', value: bVal })
      continue
    }
    if (i >= b.length) {
      diffs.push({ path: subPath, type: 'removed', oldValue: aVal })
      continue
    }
    diffs.push(...compareValues(subPath, aVal, bVal))
  }
  return diffs
}

function compareObjects(path, a, b) {
  const diffs = []
  const allKeys = new Set([...Object.keys(a), ...Object.keys(b)])
  for (const key of allKeys) {
    const subPath = path ? `${path}.${key}` : key
    const aVal = a[key]
    const bVal = b[key]
    diffs.push(...compareValues(subPath, aVal, bVal))
  }
  return diffs
}

function compareValues(path, a, b) {
  const aUndef = a === undefined
  const bUndef = b === undefined
  if (aUndef && bUndef) return []
  if (aUndef) return [{ path, type: 'added', value: b }]
  if (bUndef) return [{ path, type: 'removed', oldValue: a }]

  const aPrim = isPrimitive(a)
  const bPrim = isPrimitive(b)
  if (aPrim && bPrim) return comparePrimitive(path, a, b)
  if (aPrim !== bPrim) {
    return [{ path, type: 'modified', oldValue: a, value: b }]
  }
  if (Array.isArray(a) && Array.isArray(b)) return compareArrays(path, a, b)
  if (Array.isArray(a) || Array.isArray(b)) {
    return [{ path, type: 'modified', oldValue: a, value: b }]
  }
  if (typeof a === 'object' && a !== null && typeof b === 'object' && b !== null) {
    return compareObjects(path, a, b)
  }
  return comparePrimitive(path, a, b)
}

/**
 * Returns an array of diff entries: { path, type, value?, oldValue? }
 * type is one of: 'added' | 'removed' | 'modified' | 'unchanged'
 */
export function diffJson(a, b) {
  return compareValues('', a, b)
}

/**
 * Filter to only meaningful changes (exclude unchanged).
 */
export function diffChanges(diffs) {
  return diffs.filter((d) => d.type !== 'unchanged')
}

/**
 * Summary counts: added, removed, modified, unchanged.
 */
export function diffSummary(diffs) {
  const summary = { added: 0, removed: 0, modified: 0, unchanged: 0 }
  for (const d of diffs) {
    if (summary[d.type] !== undefined) summary[d.type]++
  }
  return summary
}
