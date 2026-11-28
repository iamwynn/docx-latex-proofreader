import { AlertTriangle, CheckCircle2, FileText, FolderOpen, Moon, PanelRight, RefreshCw, Sun, X } from 'lucide-react'
import type { ReactNode } from 'react'

interface ToolbarProps {
  fileName?: string
  totalMathCount: number
  errorCount: number
  onOpen: () => void
  onCloseFile: () => void
  onReload: () => void
  canReload: boolean
  isReloading: boolean
  lastChecked: Date | null
  onToggleSidebar: () => void
  sidebarOpen: boolean
  darkMode: boolean
  onToggleTheme: () => void
  children?: ReactNode
}

export function Toolbar({
  fileName,
  totalMathCount,
  errorCount,
  onOpen,
  onCloseFile,
  onReload,
  canReload,
  isReloading,
  lastChecked,
  onToggleSidebar,
  sidebarOpen,
  darkMode,
  onToggleTheme,
  children,
}: ToolbarProps) {
  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/95">
      <div className="flex min-h-[72px] flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
        <a href="#" className="flex shrink-0 items-center gap-2.5 text-slate-950 dark:text-white" aria-label="LaTeX Viewer and Docx Proofreader home">
          <img src="/logo.svg" alt="Docx LaTeX Proofreader logo" className="h-7 w-7 object-contain" />
          <span className="hidden text-[15px] font-semibold tracking-tight sm:inline">LaTeX Viewer · Document Proofreader</span>
        </a>

        {fileName && (
          <>
            <span className="hidden h-8 w-px bg-slate-200 lg:block dark:bg-slate-800" />
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <span className="hidden shrink-0 items-center justify-center rounded-md bg-slate-100 p-1.5 text-slate-500 sm:flex dark:bg-slate-800 dark:text-slate-400">
                <FileText size={15} aria-hidden="true" />
              </span>
              <span className="max-w-[200px] truncate text-sm font-medium text-slate-700 dark:text-slate-200" title={fileName}>{fileName}</span>
              <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 md:inline-flex dark:bg-slate-800 dark:text-slate-300">{totalMathCount} formulas</span>
              <span className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:inline-flex ${errorCount ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'}`}>
                {errorCount ? <AlertTriangle size={13} aria-hidden="true" /> : <CheckCircle2 size={13} aria-hidden="true" />}
                {errorCount} {errorCount === 1 ? 'Syntax Error' : 'Syntax Errors'}
              </span>
            </div>
          </>
        )}

        <div className="ml-auto flex items-center gap-2">
          {fileName && (
            <button type="button" onClick={onCloseFile} className="secondary-button px-2.5" aria-label="Close file" title="Close file">
              <X size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Close</span>
            </button>
          )}
          <button type="button" onClick={onOpen} className="secondary-button">
            <FolderOpen size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Open file</span>
          </button>
          {fileName && (
            <span className="group relative">
              <button type="button" onClick={onReload} disabled={!canReload || isReloading} className="primary-button disabled:cursor-not-allowed disabled:opacity-45" aria-label="Reload file" title={!canReload ? 'Reload is available when opened with the file picker.' : 'Reload file (R)'}>
                <RefreshCw size={15} className={isReloading ? 'animate-spin' : ''} aria-hidden="true" />
                <span className="hidden sm:inline">Reload</span>
              </button>
              {!canReload && (
                <span role="tooltip" className="pointer-events-none absolute right-0 top-full z-40 mt-2 hidden w-56 rounded-lg bg-slate-900 px-3 py-2 text-xs leading-5 text-white shadow-lg group-hover:block group-focus-within:block">
                  Reopen with the file picker to enable one-click reload.
                </span>
              )}
            </span>
          )}
          {lastChecked && <span className="hidden text-[11px] text-slate-400 xl:inline">Last checked at {lastChecked.toLocaleTimeString()}</span>}
          {fileName && <span className="hidden h-7 w-px bg-slate-200 sm:block dark:bg-slate-800" />}
          {fileName && (
            <button type="button" className={`icon-button ${sidebarOpen ? 'text-blue-700 dark:text-blue-300' : ''}`} onClick={onToggleSidebar} aria-label={sidebarOpen ? 'Hide error inspector' : 'Show error inspector'} aria-pressed={sidebarOpen}>
              <PanelRight size={17} aria-hidden="true" />
            </button>
          )}
          <button type="button" className="icon-button" onClick={onToggleTheme} aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}>
            {darkMode ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
          </button>
          {children}
        </div>
      </div>
    </header>
  )
}
