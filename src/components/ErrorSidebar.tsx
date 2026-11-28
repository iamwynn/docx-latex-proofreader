import { AlertTriangle, Check, CheckCircle2, Copy, ScanSearch } from 'lucide-react'
import type { MathErrorItem } from '../types/docx'

interface ErrorSidebarProps {
  errors: MathErrorItem[]
  onCopy: (rawLatex: string) => void
  copiedLatex: string | null
  onNavigateError?: (error: MathErrorItem) => void
}

export function ErrorSidebar({ errors, onCopy, copiedLatex, onNavigateError }: ErrorSidebarProps) {
  const goToError = (error: MathErrorItem) => {
    if (onNavigateError) {
      onNavigateError(error)
      return
    }
    const target = document.getElementById(error.id)
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    if (target) {
      target.classList.remove('error-pulse')
      requestAnimationFrame(() => target.classList.add('error-pulse'))
      window.setTimeout(() => target.classList.remove('error-pulse'), 1500)
    }
  }

  return (
    <aside className="flex w-full shrink-0 flex-col border-t border-slate-200 bg-slate-50/80 md:w-80 md:border-l md:border-t-0 xl:w-96 dark:border-slate-800 dark:bg-slate-950/70" aria-label="Syntax error inspector">
      <div className="flex items-start justify-between border-b border-slate-200 px-5 py-5 dark:border-slate-800">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Syntax inspector</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Review formulas that need attention</p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${errors.length ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'}`}>
          {errors.length ? <AlertTriangle size={13} aria-hidden="true" /> : <CheckCircle2 size={13} aria-hidden="true" />}
          {errors.length}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {errors.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center px-5 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <CheckCircle2 size={22} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-100">All clear</h3>
            <p className="mt-1.5 text-xs leading-5 text-slate-500 dark:text-slate-400">Every LaTeX expression rendered cleanly. No syntax errors were found.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {errors.map((error) => (
              <section
                key={error.id}
                className="rounded-xl border border-red-200 bg-white p-4 shadow-sm dark:border-red-950 dark:bg-slate-900"
                onClick={(event) => {
                  if (!(event.target instanceof Element) || !event.target.closest('button')) goToError(error)
                }}
                onKeyDown={(event) => {
                  if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                    event.preventDefault()
                    goToError(error)
                  }
                }}
                tabIndex={0}
                aria-label={`Syntax error ${error.index}: jump to formula`}
              >
                <button type="button" className="flex w-full items-center gap-2 text-left" onClick={() => goToError(error)} aria-label={`Jump to error ${error.index}`}>
                  <span className="flex size-6 items-center justify-center rounded-md bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300">
                    <AlertTriangle size={13} aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    Syntax error #{error.index}{error.location ? ` · ${error.location}` : ''}
                  </span>
                  <ScanSearch className="ml-auto text-slate-400" size={15} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => goToError(error)} className="mt-3 block max-h-20 w-full overflow-hidden break-all rounded-lg bg-slate-50 px-3 py-2 text-left font-mono text-xs leading-5 text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                  {error.rawLatex}
                </button>
                <p className="mt-3 text-xs leading-5 text-red-700 dark:text-red-300">{error.message}</p>
                <button type="button" onClick={() => onCopy(error.rawLatex)} className="secondary-button mt-3 w-full justify-center">
                  {copiedLatex === error.rawLatex ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {copiedLatex === error.rawLatex ? 'Copied' : 'Copy raw LaTeX'}
                </button>
              </section>
            ))}
          </div>
        )}
      </div>
      <div className="border-t border-slate-200 px-5 py-3 text-[11px] text-slate-400 dark:border-slate-800 dark:text-slate-500">
        Click an error to locate it in the document.
      </div>
    </aside>
  )
}
