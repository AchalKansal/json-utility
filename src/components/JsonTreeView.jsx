import { useState } from 'react'

function JsonTreeView({ data, filterKey, depth = 0 }) {
  const [expanded, setExpanded] = useState(depth < 2)

  const matchesFilter = (key) => {
    if (!filterKey.trim()) return true
    return String(key).toLowerCase().includes(filterKey.toLowerCase())
  }

  const renderLeaf = (value) => {
    if (value === null) return <span className="json-null">null</span>
    if (typeof value === 'boolean') return <span className="json-boolean">{String(value)}</span>
    if (typeof value === 'number') return <span className="json-number">{value}</span>
    if (typeof value === 'string') return <span className="json-string">"{value}"</span>
    return null
  }

  const renderNode = (key, value, isArrayIndex = false) => {
    const keyDisplay = isArrayIndex ? `[${key}]` : `"${key}"`
    const leaf = renderLeaf(value)
    if (leaf !== null) {
      return (
        <div
          key={key}
          className={`tree-item ${matchesFilter(key) && filterKey ? 'filter-match' : ''}`}
        >
          <span className="json-key">{keyDisplay}:</span> {leaf}
        </div>
      )
    }
    return (
      <div
        key={key}
        className={`tree-item ${matchesFilter(key) && filterKey ? 'filter-match' : ''}`}
      >
        <span className="json-key">{keyDisplay}:</span>{' '}
        <JsonTreeView data={value} filterKey={filterKey} depth={depth + 1} />
      </div>
    )
  }

  if (data === null) return <span className="json-null">null</span>
  if (typeof data === 'boolean') return <span className="json-boolean">{String(data)}</span>
  if (typeof data === 'number') return <span className="json-number">{data}</span>
  if (typeof data === 'string') return <span className="json-string">"{data}"</span>

  if (Array.isArray(data)) {
    const items = filterKey
      ? data.map((item, i) => {
          const matches = matchesFilter(i) || (typeof item === 'object' && item && JSON.stringify(item).toLowerCase().includes(filterKey.toLowerCase()))
          return matches ? { i, item } : null
        }).filter(Boolean)
      : data.map((item, i) => ({ i, item }))

    return (
      <span className="json-array">
        <span className="toggle" onClick={() => setExpanded(!expanded)}>
          [{expanded ? '−' : '+'}] {data.length} items
        </span>
        {expanded && items.length > 0 && (
          <div className="tree-children">
            {items.map(({ i, item }) => renderNode(i, item, true))}
          </div>
        )}
        {expanded && items.length === 0 && filterKey && (
          <div className="tree-children json-muted">No matches for "{filterKey}"</div>
        )}
      </span>
    )
  }

  if (typeof data === 'object') {
    const entries = Object.entries(data)
    const filtered = filterKey ? entries.filter(([k]) => matchesFilter(k)) : entries

    return (
      <span className="json-object">
        <span className="toggle" onClick={() => setExpanded(!expanded)}>
          {'{'} {expanded ? '−' : '+'} {'}'} {entries.length} keys
        </span>
        {expanded && filtered.length > 0 && (
          <div className="tree-children">
            {filtered.map(([k, v]) => renderNode(k, v, false))}
          </div>
        )}
        {expanded && filtered.length === 0 && filterKey && (
          <div className="tree-children json-muted">No matches for "{filterKey}"</div>
        )}
      </span>
    )
  }

  return <span>{String(data)}</span>
}

export default JsonTreeView
