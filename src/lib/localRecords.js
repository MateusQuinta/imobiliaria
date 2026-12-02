// Local demo changes stay in this browser. These records never grant server access.
const KEY = 'vivabelle_demo_records'
function read() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} } }
export function applyLocalChanges(table, rows) {
  const changes = read()[table] || {}
  return rows.map(row => ({ ...row, ...changes[row.id] }))
}
export function updateLocalRecord(table, id, changes) {
  const records = read()
  records[table] = { ...records[table], [id]: { ...records[table]?.[id], ...changes } }
  localStorage.setItem(KEY, JSON.stringify(records))
  if (table === 'admin_users') {
    const session = JSON.parse(localStorage.getItem('vivabelle_local_auth') || 'null')
    if (session?.id === id) localStorage.setItem('vivabelle_local_auth', JSON.stringify({ ...session, ...changes }))
  }
}
export function getLocalVisits(seed) {
  return getLocalRows('visits',seed)
}
export function getLocalRows(table,seed) {
  const changes = read()[table] || {}
  const ids = new Set(seed.map(row => String(row.id)))
  return [...applyLocalChanges(table, seed), ...Object.entries(changes).filter(([id]) => !ids.has(id)).map(([id, data]) => ({ id, ...data }))]
}
