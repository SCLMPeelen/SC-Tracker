function parseCsvLine(line) {
  const cells = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          cur += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        cur += char
      }
    } else if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      cells.push(cur)
      cur = ''
    } else {
      cur += char
    }
  }
  cells.push(cur)
  return cells
}

// Parses CSV text into an array of row objects keyed by the header row.
export function parseCsv(text) {
  const lines = text.split(/\r\n|\n/).filter((l) => l.trim() !== '')
  if (lines.length === 0) return []
  const headers = parseCsvLine(lines[0]).map((h) => h.trim())
  return lines.slice(1).map((line) => {
    const cells = parseCsvLine(line)
    const row = {}
    headers.forEach((h, i) => {
      row[h] = (cells[i] ?? '').trim()
    })
    return row
  })
}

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
