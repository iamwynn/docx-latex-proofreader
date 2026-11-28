import type { MathErrorItem, ProcessedSpreadsheet, SpreadsheetCell, SpreadsheetRow, SpreadsheetSheet } from '../types/docx'
import { findMathMatches } from './mathUtils'

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character)
}

export async function processSpreadsheet(arrayBuffer: ArrayBuffer): Promise<ProcessedSpreadsheet> {
  const [{ default: xlsx }, { default: katex }] = await Promise.all([
    import('xlsx'),
    import('katex'),
  ])
  const workbook = xlsx.read(arrayBuffer, { type: 'array' })
  const errors: MathErrorItem[] = []
  let totalMathCount = 0

  const sheets: SpreadsheetSheet[] = workbook.SheetNames.map((name, sheetIndex) => {
    const worksheet = workbook.Sheets[name]
    const range = xlsx.utils.decode_range(worksheet['!ref'] || 'A1')
    const rows: SpreadsheetRow[] = []
    let lastRow = range.s.r - 1
    let lastColumn = range.s.c - 1
    const cellAddressPattern = /^[A-Z]{1,3}[1-9]\d*$/i

    const getCellText = (address: string): string => {
      const sourceCell = worksheet[address]
      if (!sourceCell) return ''
      return typeof sourceCell.v === 'string' ? sourceCell.v : xlsx.utils.format_cell(sourceCell)
    }

    for (const address of Object.keys(worksheet)) {
      if (!cellAddressPattern.test(address)) continue
      const { r, c } = xlsx.utils.decode_cell(address)
      if (r < range.s.r || r > range.e.r || c < range.s.c || c > range.e.c) continue
      const sourceCell = worksheet[address]
      if (!getCellText(address).trim() && !sourceCell.f) continue
      lastRow = Math.max(lastRow, r)
      lastColumn = Math.max(lastColumn, c)
    }

    const columnCount = lastRow < range.s.r || lastColumn < range.s.c
      ? 0
      : lastColumn - range.s.c + 1

    for (let rowIndex = range.s.r; rowIndex <= lastRow; rowIndex += 1) {
      const row: SpreadsheetCell[] = []
      for (let columnIndex = range.s.c; columnIndex <= lastColumn; columnIndex += 1) {
        const address = xlsx.utils.encode_cell({ r: rowIndex, c: columnIndex })
        const text = getCellText(address)
        const matches = findMathMatches(text)
        const pieces: string[] = []
        let cursor = 0

        for (const math of matches) {
          if (math.start > cursor) pieces.push(escapeHtml(text.slice(cursor, math.start)))
          const rendered = katex.renderToString(math.content, {
            displayMode: math.displayMode,
            throwOnError: false,
            errorColor: '#ef4444',
            strict: 'ignore',
          })
          const errorElement = new DOMParser().parseFromString(rendered, 'text/html').querySelector('.katex-error')
          const id = `spreadsheet-math-${sheetIndex}-${rowIndex}-${columnIndex}-${totalMathCount}`
          pieces.push(`<span class="math-interactive" data-raw-latex="${escapeHtml(math.raw)}" data-math-index="${totalMathCount}" role="button" tabindex="0" aria-label="Copy LaTeX ${escapeHtml(math.raw)}"${errorElement ? ` id="${id}"` : ''}>${rendered}</span>`)
          if (errorElement) {
            errors.push({
              id,
              index: errors.length + 1,
              rawLatex: math.raw,
              message: errorElement.getAttribute('title') || errorElement.textContent?.trim() || 'Unable to render this expression.',
              location: `${name}!${address}`,
              sheetName: name,
            })
          }
          totalMathCount += 1
          cursor = math.end
        }

        if (cursor < text.length) pieces.push(escapeHtml(text.slice(cursor)))
        row.push({ address, text, html: pieces.join(''), hasMath: matches.length > 0 })
      }
      rows.push({
        index: rowIndex,
        hasMath: row.some((cell) => cell.hasMath),
        cells: row,
      })
    }

    return {
      name,
      rows,
      columnCount,
      startRow: range.s.r,
      startColumn: range.s.c,
    }
  })

  return { sheets, errors, totalMathCount }
}
