import { useState, useCallback } from 'react'
import JsonTreeView from './components/JsonTreeView'
import JsonStats from './components/JsonStats'
import JsonCompare from './components/JsonCompare'
import { jsonToXml, jsonToYaml, jsonToCsv } from './utils/converters'
import './App.css'

function syntaxHighlight(jsonStr) {
  if (!jsonStr) return ''
  const P = '\uE000' // private use char, safe placeholder
  const strings = []
  // 1. Extract all quoted strings first (keys and values) to avoid matching numbers/etc inside them
  const withoutStrings = jsonStr.replace(/("(?:[^"\\]|\\.)*")/g, (match) => {
    const id = strings.length
    strings.push(match)
    return `${P}S${id}${P}`
  })
  // 2. Now safe to replace booleans, null, numbers (they can't be inside strings anymore)
  const withPlaceholders = withoutStrings
    .replace(/\b(true|false)\b/g, (m) => `${P}B${m}${P}`)
    .replace(/\bnull\b/g, `${P}N${P}`)
    .replace(/\b(-?\d+\.?\d*(?:[eE][+-]?\d+)?)\b/g, (n) => `${P}D${n}${P}`)
  // 3. Restore strings: keys ("id":) get json-key, values get json-string
  return withPlaceholders
    .replace(new RegExp(`${P}S(\\d+)${P}(\\s*:)`, 'g'), (_, id, colon) => {
      const key = strings[parseInt(id, 10)]
      return `<span class="json-key">${key}</span>${colon}`
    })
    .replace(new RegExp(`${P}S(\\d+)${P}`, 'g'), (_, id) => {
      const str = strings[parseInt(id, 10)]
      return `<span class="json-string">${str}</span>`
    })
    .replace(new RegExp(`${P}B([^${P}]+)${P}`, 'g'), (_, b) => `<span class="json-boolean">${b}</span>`)
    .replace(new RegExp(`${P}N${P}`, 'g'), '<span class="json-null">null</span>')
    .replace(new RegExp(`${P}D([^${P}]+)${P}`, 'g'), (_, d) => `<span class="json-number">${d}</span>`)
}

function App() {
  const [viewMode, setViewMode] = useState('formatter') // 'formatter' | 'compare'
  const [jsonInput, setJsonInput] = useState('')
  const [parsedJson, setParsedJson] = useState(null)
  const [error, setError] = useState('')
  const [filterKey, setFilterKey] = useState('')
  const [isMinified, setIsMinified] = useState(false)
  const [treeView, setTreeView] = useState(false)
  const [indentSize, setIndentSize] = useState(2)
  const [copied, setCopied] = useState(false)
  const [outputMode, setOutputMode] = useState('json') // 'json' | 'xml' | 'yaml' | 'csv'

  const formatJson = useCallback((obj, indent = indentSize) => {
    return JSON.stringify(obj, null, indent)
  }, [indentSize])

  const minifyJson = useCallback((obj) => {
    return JSON.stringify(obj)
  }, [])

  const parseAndUpdate = useCallback((input) => {
    if (!input.trim()) {
      setParsedJson(null)
      setError('')
      return
    }
    try {
      const parsed = JSON.parse(input)
      setParsedJson(parsed)
      setError('')
    } catch (e) {
      setParsedJson(null)
      setError(e.message || 'Invalid JSON')
    }
  }, [])

  const handleInputChange = (e) => {
    const value = e.target.value
    setJsonInput(value)
    parseAndUpdate(value)
  }

  const handleFormat = () => {
    if (!parsedJson) return
    const formatted = formatJson(parsedJson)
    setJsonInput(formatted)
    setIsMinified(false)
  }

  const handleMinify = () => {
    if (!parsedJson) return
    const minified = minifyJson(parsedJson)
    setJsonInput(minified)
    setIsMinified(true)
  }

  const getOutputText = useCallback(() => {
    if (!parsedJson) return jsonInput
    if (outputMode === 'xml') return jsonToXml(parsedJson)
    if (outputMode === 'yaml') return jsonToYaml(parsedJson, indentSize)
    if (outputMode === 'csv') return jsonToCsv(parsedJson)
    return isMinified ? minifyJson(parsedJson) : formatJson(parsedJson)
  }, [parsedJson, outputMode, isMinified, formatJson, minifyJson, indentSize, jsonInput])

  const handleCopy = async () => {
    const text = getOutputText()
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      alert('Failed to copy')
    }
  }

  const handleDownload = () => {
    const text = getOutputText()
    if (!text) return
    const ext = { json: 'json', xml: 'xml', yaml: 'yaml', csv: 'csv' }[outputMode]
    const mime = { json: 'application/json', xml: 'application/xml', yaml: 'text/yaml', csv: 'text/csv' }[outputMode]
    const blob = new Blob([text], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `data.${ext}`
    a.click()
    URL.revokeObjectURL(url)
  }

  const loadSample = () => {
    const sample = {
      a: { b: '123' },
      x: '123',
      xyz: '1231231',
      name: 'John Doe',
      age: 30,
      hobbies: ['reading', 'gaming'],
      active: true
    }
    const str = formatJson(sample)
    setJsonInput(str)
    parseAndUpdate(str)
    setIsMinified(false)
  }

  const handleClear = () => {
    setJsonInput('')
    setParsedJson(null)
    setError('')
    setFilterKey('')
    setOutputMode('json')
  }

  const setConvertMode = (mode) => {
    setOutputMode(mode)
    if (mode !== 'json') setTreeView(false)
  }

  const outputText =
    outputMode === 'json' && parsedJson
      ? isMinified ? minifyJson(parsedJson) : formatJson(parsedJson)
      : outputMode !== 'json' && parsedJson
        ? getOutputText()
        : ''

  const highlightFilter = (html) => {
    if (!filterKey.trim()) return html
    const escaped = filterKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const keyRegex = new RegExp(`(<span class="json-key">)"([^"]*${escaped}[^"]*)"(</span>\\s*:)`, 'gi')
    return html.replace(keyRegex, '<mark class="filter-highlight">$1"$2"$3</mark>')
  }

  const highlightedOutput =
    outputMode === 'json'
      ? highlightFilter(syntaxHighlight(outputText.replace(/</g, '&lt;').replace(/>/g, '&gt;')))
      : outputText.replace(/</g, '&lt;').replace(/>/g, '&gt;')

  if (viewMode === 'compare') {
    return (
      <div className="app">
        <header className="header">
          <h1>JSON Formatter</h1>
          <p className="tagline">Format, minify, filter, compare & explore your JSON</p>
          <nav className="view-nav">
            <button
              type="button"
              className="view-nav-link"
              onClick={() => setViewMode('formatter')}
            >
              Formatter
            </button>
            <button
              type="button"
              className="view-nav-link active"
              onClick={() => setViewMode('compare')}
            >
              Compare
            </button>
          </nav>
        </header>
        <JsonCompare onBack={() => setViewMode('formatter')} />
      </div>
    )
  }

  return (
    <div className="app">
      <header className="header">
        <h1>JSON Formatter</h1>
        <p className="tagline">Format, minify, filter & explore your JSON</p>
        <nav className="view-nav">
          <button
            type="button"
            className="view-nav-link active"
            onClick={() => setViewMode('formatter')}
          >
            Formatter
          </button>
          <button
            type="button"
            className="view-nav-link"
            onClick={() => setViewMode('compare')}
          >
            Compare
          </button>
        </nav>
      </header>

      <div className="toolbar">
        <div className="toolbar-group">
          <button onClick={handleFormat} disabled={!parsedJson} title="Pretty print">
            Format
          </button>
          <button onClick={handleMinify} disabled={!parsedJson} title="Minify">
            Minify
          </button>
          <button onClick={handleCopy} disabled={!parsedJson} title="Copy">
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button onClick={handleDownload} disabled={!parsedJson} title="Download">
            Download
          </button>
          <button onClick={loadSample} title="Load sample">
            Sample
          </button>
          <button onClick={handleClear} className="btn-clear" title="Clear all">
            Clear
          </button>
          <span className="toolbar-divider">|</span>
          <span className="convert-label">Convert to:</span>
          <button
            onClick={() => setConvertMode('xml')}
            disabled={!parsedJson}
            className={outputMode === 'xml' ? 'active' : ''}
            title="Convert to XML"
          >
            XML
          </button>
          <button
            onClick={() => setConvertMode('yaml')}
            disabled={!parsedJson}
            className={outputMode === 'yaml' ? 'active' : ''}
            title="Convert to YAML"
          >
            YAML
          </button>
          <button
            onClick={() => setConvertMode('csv')}
            disabled={!parsedJson}
            className={outputMode === 'csv' ? 'active' : ''}
            title="Convert to CSV"
          >
            CSV
          </button>
          <button
            onClick={() => setOutputMode('json')}
            disabled={!parsedJson}
            className={outputMode === 'json' ? 'active' : ''}
            title="JSON output"
          >
            JSON
          </button>
        </div>
        <div className="toolbar-group">
          <label className="indent-select">
            Indent
            <select value={indentSize} onChange={(e) => setIndentSize(Number(e.target.value))}>
              <option value={2}>2</option>
              <option value={4}>4</option>
              <option value={1}>1</option>
            </select>
          </label>
          <label className="filter-input">
            Filter key
            <input
              type="text"
              placeholder='e.g. a, x, name'
              value={filterKey}
              onChange={(e) => setFilterKey(e.target.value)}
            />
          </label>
          <label className="tree-toggle">
            <input
              type="checkbox"
              checked={treeView}
              onChange={(e) => setTreeView(e.target.checked)}
              disabled={!parsedJson}
            />
            Tree view
          </label>
        </div>
      </div>

      {parsedJson && <JsonStats data={parsedJson} />}
      {error && (
        <div className="error-bar">
          <span className="error-icon">⚠</span> {error}
        </div>
      )}

      <div className="main-content">
        <div className="panel input-panel">
          <div className="panel-title">Input</div>
          <textarea
            className="json-input"
            value={jsonInput}
            onChange={handleInputChange}
            placeholder='Paste JSON here... e.g. {"a":{"b":"123"},"x":"123","xyz":"1231231"}'
            spellCheck={false}
          />
        </div>
        <div className="panel output-panel">
          <div className="panel-title">
            Output {treeView ? '(Tree)' : outputMode !== 'json' ? `(${outputMode.toUpperCase()})` : ''}
          </div>
          <div className="output-content">
            {treeView && parsedJson && outputMode === 'json' ? (
              <JsonTreeView data={parsedJson} filterKey={filterKey} />
            ) : parsedJson ? (
              <pre
                className="json-output"
                dangerouslySetInnerHTML={{
                __html: highlightedOutput || (parsedJson && outputMode !== 'json' ? '<span class="json-muted">(empty)</span>' : '<span class="json-muted">Enter valid JSON</span>')
              }}
              />
            ) : (
              <pre className="json-output json-muted">Formatted output will appear here</pre>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
