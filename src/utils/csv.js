// Turns an array of plain objects into a CSV string and triggers a
// browser download. Minimal quoting: wraps any value containing a comma,
// quote, or newline in quotes and escapes internal quotes.
function escapeCell(value) {
  const str = String(value ?? '')
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function downloadCsv(filename, columns, rows) {
  const lines = [columns.join(',')]
  rows.forEach((row) => {
    lines.push(columns.map((col) => escapeCell(row[col])).join(','))
  })

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
