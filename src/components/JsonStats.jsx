function countStats(obj) {
  let objects = 0
  let arrays = 0
  let keys = 0
  let primitiveValues = 0

  function traverse(val) {
    if (val === null) {
      primitiveValues++
      return
    }
    if (typeof val !== 'object') {
      primitiveValues++
      return
    }
    if (Array.isArray(val)) {
      arrays++
      val.forEach(traverse)
      return
    }
    objects++
    keys += Object.keys(val).length
    Object.values(val).forEach(traverse)
  }

  traverse(obj)
  return { objects, arrays, keys, primitiveValues }
}

function JsonStats({ data }) {
  const stats = countStats(data)
  const total = stats.objects + stats.arrays + stats.keys + stats.primitiveValues

  return (
    <div className="json-stats">
      <span className="stat" title="Number of objects">{stats.objects} objects</span>
      <span className="stat-divider">•</span>
      <span className="stat" title="Number of arrays">{stats.arrays} arrays</span>
      <span className="stat-divider">•</span>
      <span className="stat" title="Total keys">{stats.keys} keys</span>
      <span className="stat-divider">•</span>
      <span className="stat" title="Primitive values">{stats.primitiveValues} primitives</span>
      <span className="stat-divider">•</span>
      <span className="stat" title="Size in bytes">
        {new Blob([JSON.stringify(data)]).size} bytes
      </span>
    </div>
  )
}

export default JsonStats
