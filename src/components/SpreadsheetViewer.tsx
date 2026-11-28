import { useEffect, useRef } from 'react'
import { Filter } from 'lucide-react'
import type { ClipboardEvent, KeyboardEvent } from 'react'
import type { ProcessedSpreadsheet, SpreadsheetSheet } from '../types/docx'

interface SpreadsheetViewerProps {
  spreadsheet: ProcessedSpreadsheet
  activeSheet: string
  onSheetChange: (sheetName: string) => void
  onCopy: (rawLatex: string) => void
  latexRowsOnly: boolean
  onLatexRowsOnlyChange: (enabled: boolean) => void
}

function columnLabel(index: number): string {
  let value = index + 1
  let label = ''
  while (value > 0) {
    value -= 1
    label = String.fromCharCode(65 + (value % 26)) + label
    value = Math.floor(value / 26)
  }
  return label
}

function getSheet(spreadsheet: ProcessedSpreadsheet, name: string): SpreadsheetSheet | undefined {
  return spreadsheet.sheets.find((sheet) => sheet.name === name) ?? spreadsheet.sheets[0]
}

export function SpreadsheetViewer({
  spreadsheet,
  activeSheet,
  onSheetChange,
  onCopy,
  latexRowsOnly,
  onLatexRowsOnlyChange,
}: SpreadsheetViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const sheet = getSheet(spreadsheet, activeSheet)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const handleClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return
      const math = event.target.closest<HTMLElement>('.math-interactive')
      if (!math) return
      onCopy(math.dataset.rawLatex ?? '')
      math.classList.add('math-copied')
      window.setTimeout(() => math.classList.remove('math-copied'), 1000)
    }
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof Element) {
        const math = event.target.closest<HTMLElement>('.math-interactive')
        if (!math) return
        event.preventDefault()
        onCopy(math.dataset.rawLatex ?? '')
        math.classList.add('math-copied')
        window.setTimeout(() => math.classList.remove('math-copied'), 1000)
      }
    }
    container.addEventListener('click', handleClick)
    container.addEventListener('keydown', handleKeyDown)
    return () => {
      container.removeEventListener('click', handleClick)
      container.removeEventListener('keydown', handleKeyDown)
    }
  }, [onCopy, spreadsheet, activeSheet])

  const handleCopyEvent = (event: ClipboardEvent<HTMLElement>) => {
    const selection = window.getSelection()
    if (selection?.toString()) return
    const target = event.target
    if (target instanceof Element && target.closest('.math-interactive')) event.preventDefault()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c' && event.target instanceof Element) {
      const math = event.target.closest<HTMLElement>('.math-interactive')
      if (!math) return
      const raw = math.dataset.rawLatex
      if (raw) {
        event.preventDefault()
        onCopy(raw)
      }
    }
  }

  if (!sheet) return null

  const latexRows = sheet.rows.filter((row) => row.hasMath)
  const visibleRows = latexRowsOnly ? latexRows : sheet.rows

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden" aria-label="Spreadsheet viewer">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-slate-100 px-3 py-1.5 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${latexRowsOnly ? 'border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'}`}
          aria-pressed={latexRowsOnly}
          aria-label={latexRowsOnly ? 'Show all spreadsheet rows' : 'Show only rows containing LaTeX'}
          onClick={() => onLatexRowsOnlyChange(!latexRowsOnly)}
        >
          <Filter size={14} aria-hidden="true" />
          <span>LaTeX only ({latexRows.length})</span>
        </button>
      </div>
      <div
        id="document-scroll"
        ref={containerRef}
        className="min-h-0 min-w-0 flex-1 overflow-auto bg-white dark:bg-slate-950"
        onCopy={handleCopyEvent}
        onKeyDown={handleKeyDown}
      >
        {visibleRows.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center" role="status">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {latexRowsOnly ? 'No LaTeX formulas on this sheet' : 'This sheet has no populated cells'}
            </h2>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {latexRowsOnly ? 'Show all rows to review the rest of the sheet.' : 'There is nothing to display in this worksheet.'}
            </p>
            {latexRowsOnly && (
              <button type="button" className="secondary-button mt-4" onClick={() => onLatexRowsOnlyChange(false)}>
                Show all rows
              </button>
            )}
          </div>
        ) : (
        <table className="spreadsheet-grid">
          <colgroup>
            <col className="spreadsheet-index-column" />
            {Array.from({ length: sheet.columnCount }, (_, columnIndex) => (
              <col key={columnIndex} className="spreadsheet-data-column" />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th className="spreadsheet-corner" aria-label="Row and column headers" />
              {Array.from({ length: sheet.columnCount }, (_, columnIndex) => (
                <th scope="col" key={columnIndex} className="spreadsheet-column-header">
                  {columnLabel(sheet.startColumn + columnIndex)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => (
              <tr key={row.index}>
                <th scope="row" className="spreadsheet-row-header">{row.index + 1}</th>
                {row.cells.map((cell) => (
                  <td key={cell.address} data-cell-address={cell.address} className="spreadsheet-cell">
                    <span dangerouslySetInnerHTML={{ __html: cell.html || '&nbsp;' }} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        )}
      </div>
      {spreadsheet.sheets.length > 1 && (
        <div className="shrink-0 border-t border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 shrink-0 gap-1 overflow-x-auto whitespace-nowrap px-3 pt-1" role="tablist" aria-label="Workbook sheets">
            {spreadsheet.sheets.map((item) => (
              <button
                type="button"
                key={item.name}
                role="tab"
                aria-selected={item.name === sheet.name}
                className={`max-w-48 shrink-0 truncate rounded-t-md border border-b-0 px-4 py-2 text-xs font-medium transition-colors ${item.name === sheet.name ? 'border-slate-200 bg-white text-blue-700 dark:border-slate-700 dark:bg-slate-950 dark:text-blue-300' : 'border-transparent text-slate-500 hover:bg-white/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'}`}
                onClick={() => onSheetChange(item.name)}
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
