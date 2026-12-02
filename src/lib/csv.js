// Quote every cell and neutralize formulas before opening exports in a spreadsheet.
export function csvContent(rows) {
  if (!rows.length) return ''
  const fields = [...new Set(rows.flatMap(row => Object.keys(row)))]
  const cell = value => {
    let text = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value)
    if (/^[\s]*[=+@\-\t\r]/.test(text)) text = "'" + text
    return '"' + text.replace(/"/g,'""') + '"'
  }
  return '\ufeff' + [fields,...rows.map(row => fields.map(key => row[key]))].map(row => row.map(cell).join(';')).join('\r\n')
}
export function downloadCSV(filename,rows) {
  const blob = new Blob([csvContent(rows)],{ type:'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url),1000)
}
