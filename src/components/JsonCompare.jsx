import { useState, useCallback } from 'react'
import { diffJson, diffChanges, diffSummary } from '../utils/jsonDiff'
import './JsonCompare.css'

function formatValue(val) {
  if (val === undefined) return 'undefined'
  if (val === null) return 'null'
  if (typeof val === 'string') return `"${val}"`
  if (typeof val === 'object') return JSON.stringify(val).slice(0, 80) + (JSON.stringify(val).length > 80 ? '…' : '')
  return String(val)
}

function DiffRow({ path, type, value, oldValue }) {
  const label = type === 'added' ? 'Added' : type === 'removed' ? 'Removed' : 'Modified'
  return (
    <div className={`diff-row diff-${type}`} title={path}>
      <span className="diff-path">{path || '(root)'}</span>
      <span className="diff-label">{label}</span>
      {type === 'removed' && (
        <span className="diff-old">{formatValue(oldValue)}</span>
      )}
      {type === 'modified' && (
        <>
          <span className="diff-old">{formatValue(oldValue)}</span>
          <span className="diff-arrow">→</span>
          <span className="diff-new">{formatValue(value)}</span>
        </>
      )}
      {type === 'added' && (
        <span className="diff-new">{formatValue(value)}</span>
      )}
    </div>
  )
}

export default function JsonCompare({ onBack }) {
  const [jsonA, setJsonA] = useState('')
  const [jsonB, setJsonB] = useState('')
  const [errorA, setErrorA] = useState('')
  const [errorB, setErrorB] = useState('')
  const [parsedA, setParsedA] = useState(null)
  const [parsedB, setParsedB] = useState(null)
  const [changes, setChanges] = useState(null)

  const parseInput = useCallback((input, setParsed, setError) => {
    if (!input.trim()) {
      setParsed(null)
      setError('')
      return
    }
    try {
      setParsed(JSON.parse(input))
      setError('')
    } catch (e) {
      setParsed(null)
      setError(e.message || 'Invalid JSON')
    }
  }, [])

  const handleAChange = (e) => {
    const v = e.target.value
    setJsonA(v)
    parseInput(v, setParsedA, setErrorA)
    setChanges(null)
  }

  const handleBChange = (e) => {
    const v = e.target.value
    setJsonB(v)
    parseInput(v, setParsedB, setErrorB)
    setChanges(null)
  }

  const handleCompare = () => {
    if (parsedA === null || parsedB === null) return
    const allDiffs = diffJson(parsedA, parsedB)
    const onlyChanges = diffChanges(allDiffs)
    setChanges({ allDiffs, onlyChanges, summary: diffSummary(allDiffs) })
  }

  const hasValidInput = parsedA !== null && parsedB !== null
  const showUnchanged = changes && changes.onlyChanges.length === 0 && changes.summary.unchanged > 0

  return (
    <div className="compare-view">
      <div className="compare-toolbar">
        <button type="button" className="compare-back" onClick={onBack} title="Back to formatter">
          ← Formatter
        </button>
        <button
          type="button"
          className="compare-run"
          onClick={handleCompare}
          disabled={!hasValidInput}
          title="Compare JSON A vs JSON B"
        >
          Compare
        </button>
      </div>

      {(errorA || errorB) && (
        <div className="compare-errors">
          {errorA && <div className="compare-error"><span className="compare-error-label">JSON A:</span> {errorA}</div>}
          {errorB && <div className="compare-error"><span className="compare-error-label">JSON B:</span> {errorB}</div>}
        </div>
      )}

      <div className="compare-inputs">
        <div className="compare-panel">
          <div className="compare-panel-title">JSON A</div>
          <textarea
            className="compare-textarea"
            value={jsonA}
            onChange={handleAChange}
            placeholder='Paste first JSON...'
            spellCheck={false}
          />
        </div>
        <div className="compare-panel">
          <div className="compare-panel-title">JSON B</div>
          <textarea
            className="compare-textarea"
            value={jsonB}
            onChange={handleBChange}
            placeholder='Paste second JSON...'
            spellCheck={false}
          />
        </div>
      </div>

      {changes && (
        <div className="compare-result">
          <div className="compare-summary">
            <span className="compare-summary-item added">{changes.summary.added} added</span>
            <span className="compare-summary-item removed">{changes.summary.removed} removed</span>
            <span className="compare-summary-item modified">{changes.summary.modified} modified</span>
            {changes.summary.unchanged > 0 && (
              <span className="compare-summary-item unchanged">{changes.summary.unchanged} unchanged</span>
            )}
          </div>
          <div className="compare-diff-list">
            {changes.onlyChanges.length > 0 ? (
              changes.onlyChanges.map((d, i) => (
                <DiffRow
                  key={`${d.path}-${d.type}-${i}`}
                  path={d.path}
                  type={d.type}
                  value={d.value}
                  oldValue={d.oldValue}
                />
              ))
            ) : (
              <div className="compare-no-diff">
                {showUnchanged ? 'No differences — JSON A and B are equal.' : 'No differences.'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
