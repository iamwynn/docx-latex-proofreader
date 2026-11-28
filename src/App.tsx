import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, FileUp, LoaderCircle, X } from 'lucide-react'
import type { DragEvent } from 'react'
import { DocumentViewer } from './components/DocumentViewer'
import { DropZone } from './components/DropZone'
import { ErrorSidebar } from './components/ErrorSidebar'
import { Footer } from './components/Footer'
import { SpreadsheetViewer } from './components/SpreadsheetViewer'
import { Toast } from './components/Toast'
import { Toolbar } from './components/Toolbar'
import { processDocx } from './utils/docxMathProcessor'
import { processSpreadsheet } from './utils/xlsxMathProcessor'
import type { FileSourceState, MathErrorItem, ProcessedDocument, ProcessedSpreadsheet } from './types/docx'

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const XLS_MIME = 'application/vnd.ms-excel'

type LoadedContent =
  | { kind: 'docx'; document: ProcessedDocument }
  | { kind: 'spreadsheet'; document: ProcessedSpreadsheet }

function isEditableTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (
    target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
  )
}

function getFileKind(file: File): LoadedContent['kind'] | null {
  const extension = file.name.toLowerCase().split('.').pop()
  if (extension === 'docx') return 'docx'
  if (extension === 'xlsx' || extension === 'xls' || extension === 'csv') return 'spreadsheet'
  return null
}

async function processFile(file: File, buffer: ArrayBuffer): Promise<LoadedContent> {
  const kind = getFileKind(file)
  if (kind === 'docx') return { kind, document: await processDocx(buffer) }
  if (kind === 'spreadsheet') return { kind, document: await processSpreadsheet(buffer) }
  throw new Error('Unsupported file type.')
}

function getStoredTheme(): boolean {
  try {
    return window.localStorage.getItem('theme') === 'dark'
  } catch (error) {
    console.warn('Unable to read the saved theme preference.', error)
    return false
  }
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException
    ? error.name === 'AbortError'
    : error instanceof Error && error.name === 'AbortError'
}

async function hasReadPermission(handle: NonNullable<FileSourceState['handle']>): Promise<boolean> {
  if (!handle.queryPermission) return true

  const permission = await handle.queryPermission({ mode: 'read' })
  if (permission === 'granted') return true
  if (!handle.requestPermission) return false

  return (await handle.requestPermission({ mode: 'read' })) === 'granted'
}

function App() {
  const [fileSource, setFileSource] = useState<FileSourceState | null>(null)
  const [content, setContent] = useState<LoadedContent | null>(null)
  const [activeSheet, setActiveSheet] = useState('')
  const [latexRowsOnly, setLatexRowsOnly] = useState(false)
  const [pendingSpreadsheetError, setPendingSpreadsheetError] = useState<MathErrorItem | null>(null)
  const handledSpreadsheetErrorRef = useRef<string | null>(null)
  const [lastChecked, setLastChecked] = useState<Date | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [darkMode, setDarkMode] = useState(getStoredTheme)
  const [toastMessage, setToastMessage] = useState('')
  const [copiedLatex, setCopiedLatex] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const toastTimeoutRef = useRef<number | null>(null)
  const documentOperationRef = useRef(0)

  useEffect(() => {
    const root = window.document.documentElement
    root.classList.toggle('dark', darkMode)
    root.style.colorScheme = darkMode ? 'dark' : 'light'
    try {
      window.localStorage.setItem('theme', darkMode ? 'dark' : 'light')
    } catch (error) {
      console.warn('Unable to save the theme preference.', error)
    }
  }, [darkMode])

  useEffect(() => () => {
    if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current)
  }, [])

  const showToast = useCallback((message: string) => {
    setToastMessage(message)
    if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current)
    toastTimeoutRef.current = window.setTimeout(() => setToastMessage(''), 3200)
  }, [])

  const loadFile = useCallback(async (file: File, source: FileSourceState['source'], handle: FileSourceState['handle']) => {
    if (!getFileKind(file)) {
      setErrorMessage('Please choose a .docx, .xlsx, .xls, or .csv file.')
      return
    }

    const operationId = ++documentOperationRef.current
    setErrorMessage('')
    setIsLoading(true)
    const scrollContainer = window.document.getElementById('document-scroll')
    const previousScrollTop = scrollContainer?.scrollTop ?? 0
    try {
      const buffer = await file.arrayBuffer()
      const processed = await processFile(file, buffer)
      if (operationId !== documentOperationRef.current) return
      setFileSource({ file, handle, source })
      setContent(processed)
      setActiveSheet(processed.kind === 'spreadsheet' ? processed.document.sheets[0]?.name ?? '' : '')
      setLatexRowsOnly(false)
      setPendingSpreadsheetError(null)
      setLastChecked(new Date())
      requestAnimationFrame(() => {
        const nextScrollContainer = window.document.getElementById('document-scroll')
        if (nextScrollContainer) nextScrollContainer.scrollTop = previousScrollTop
      })
    } catch (error) {
      if (operationId !== documentOperationRef.current) return
      const details = error instanceof Error ? error.message : 'The file could not be read.'
      setErrorMessage(`Unable to open this file. It may be damaged, password-protected, or currently unavailable. ${details}`)
    } finally {
      if (operationId === documentOperationRef.current) setIsLoading(false)
    }
  }, [])

  const handleCloseFile = useCallback(() => {
    documentOperationRef.current += 1
    setFileSource(null)
    setContent(null)
    setActiveSheet('')
    setLatexRowsOnly(false)
    setPendingSpreadsheetError(null)
    setLastChecked(null)
    setIsLoading(false)
    setErrorMessage('')
    setToastMessage('')
    setCopiedLatex(null)
    if (inputRef.current) inputRef.current.value = ''
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current)
      toastTimeoutRef.current = null
    }
  }, [])

  const handleOpen = useCallback(async () => {
    setErrorMessage('')
    if (!window.showOpenFilePicker) {
      inputRef.current?.click()
      return
    }

    let handle: FileSourceState['handle']
    let file: File
    try {
      const [selectedHandle] = await window.showOpenFilePicker({
        types: [{
          description: 'Documents and spreadsheets',
          accept: {
            [DOCX_MIME]: ['.docx'],
            [XLSX_MIME]: ['.xlsx'],
            [XLS_MIME]: ['.xls'],
            'text/csv': ['.csv'],
          },
        }],
        multiple: false,
      })
      if (!selectedHandle) return
      handle = selectedHandle
      file = await handle.getFile()
    } catch (error) {
      if (isAbortError(error)) return
      inputRef.current?.click()
      return
    }

    await loadFile(file, 'file-system', handle)
  }, [loadFile])

  const handleReload = useCallback(async () => {
    if (!fileSource?.handle || isLoading) return
    const operationId = ++documentOperationRef.current
    setErrorMessage('')
    setIsLoading(true)
    const scrollContainer = window.document.getElementById('document-scroll')
    const previousScrollTop = scrollContainer?.scrollTop ?? 0
    try {
      if (!(await hasReadPermission(fileSource.handle))) {
        setErrorMessage('Read access was not granted. Reopen the file and allow read access to enable reload.')
        return
      }
      const freshFile = await fileSource.handle.getFile()
      const processed = await processFile(freshFile, await freshFile.arrayBuffer())
      if (operationId !== documentOperationRef.current) return
      setFileSource({ ...fileSource, file: freshFile })
      setContent(processed)
      if (processed.kind === 'spreadsheet') {
        setActiveSheet((current) => processed.document.sheets.some((sheet) => sheet.name === current)
          ? current
          : processed.document.sheets[0]?.name ?? '')
      }
      setLastChecked(new Date())
      requestAnimationFrame(() => {
        const nextScrollContainer = window.document.getElementById('document-scroll')
        if (nextScrollContainer) nextScrollContainer.scrollTop = previousScrollTop
      })
      showToast('File reloaded and checked.')
    } catch (error) {
      if (operationId !== documentOperationRef.current) return
      const details = error instanceof Error ? error.message : 'The file could not be read.'
      setErrorMessage(`Unable to reload this file. Check that it is still available and not locked by another application. ${details}`)
    } finally {
      if (operationId === documentOperationRef.current) setIsLoading(false)
    }
  }, [fileSource, isLoading, showToast])

  const handleFile = useCallback((file: File) => loadFile(file, 'fallback', null), [loadFile])

  const handleNavigateError = useCallback((error: MathErrorItem) => {
    if (!error.sheetName) return
    handledSpreadsheetErrorRef.current = null
    setPendingSpreadsheetError({ ...error })
    setActiveSheet(error.sheetName)
    setLatexRowsOnly(true)
  }, [])

  useEffect(() => {
    if (!pendingSpreadsheetError || activeSheet !== pendingSpreadsheetError.sheetName ||
      handledSpreadsheetErrorRef.current === pendingSpreadsheetError.id) return
    const target = window.document.getElementById(pendingSpreadsheetError.id)
    if (!target) return
    target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' })
    const cell = target.closest<HTMLElement>('[data-cell-address]')
    cell?.classList.remove('error-pulse')
    requestAnimationFrame(() => cell?.classList.add('error-pulse'))
    window.setTimeout(() => cell?.classList.remove('error-pulse'), 1500)
    handledSpreadsheetErrorRef.current = pendingSpreadsheetError.id
  }, [activeSheet, content, latexRowsOnly, pendingSpreadsheetError])

  const handleCopy = useCallback(async (rawLatex: string) => {
    try {
      await navigator.clipboard.writeText(rawLatex)
      setCopiedLatex(rawLatex)
      showToast(`Copied: ${rawLatex}`)
      window.setTimeout(() => setCopiedLatex(null), 1400)
    } catch {
      setErrorMessage('Clipboard access was denied. Allow clipboard access in your browser and try again.')
    }
  }, [showToast])

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target) || event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key.toLowerCase() === 'r' && fileSource?.handle) {
        event.preventDefault()
        void handleReload()
      } else if (event.key === 'Escape' && fileSource) {
        event.preventDefault()
        handleCloseFile()
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [fileSource, handleCloseFile, handleReload])

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files[0]
    if (file) {
      if (!getFileKind(file)) {
        setErrorMessage('Please drop a .docx, .xlsx, .xls, or .csv file.')
        return
      }
      void handleFile(file)
    }
  }

  const loadedDocument = content?.document
  const errors = loadedDocument?.errors ?? []
  const totalMathCount = loadedDocument?.totalMathCount ?? 0

  return (
    <div
      className="flex h-screen flex-col overflow-hidden bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100"
      onDragEnter={(event) => {
        event.preventDefault()
        if (event.dataTransfer.types.includes('Files')) setIsDragging(true)
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false)
      }}
      onDrop={handleDrop}
    >
      <Toolbar
        fileName={fileSource?.file.name}
        totalMathCount={totalMathCount}
        errorCount={errors.length}
        onOpen={() => void handleOpen()}
        onCloseFile={handleCloseFile}
        onReload={() => void handleReload()}
        canReload={Boolean(fileSource?.handle)}
        isReloading={isLoading}
        lastChecked={lastChecked}
        onToggleSidebar={() => setSidebarOpen((current) => !current)}
        sidebarOpen={sidebarOpen}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((current) => !current)}
      />

      {isLoading && !content && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/15 backdrop-blur-[2px]" role="status" aria-live="polite">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-medium text-slate-700 shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
            <LoaderCircle size={18} className="animate-spin text-blue-700 dark:text-blue-300" aria-hidden="true" />
            Reading and checking your file…
          </div>
        </div>
      )}

      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {errorMessage && (
          <div className="mx-auto mt-3 flex w-full max-w-5xl shrink-0 items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-950 dark:bg-red-950/40 dark:text-red-200" role="alert">
            <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p className="flex-1 leading-6">{errorMessage}</p>
            <button type="button" className="icon-button -mr-1 -mt-1" aria-label="Dismiss error" onClick={() => setErrorMessage('')}>
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        )}
        {content && fileSource ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
            {content.kind === 'docx' ? (
              <DocumentViewer html={content.document.html} onCopy={(raw) => void handleCopy(raw)} />
            ) : (
              <SpreadsheetViewer
                spreadsheet={content.document}
                activeSheet={activeSheet}
                onSheetChange={setActiveSheet}
                onCopy={(raw) => void handleCopy(raw)}
                latexRowsOnly={latexRowsOnly}
                onLatexRowsOnlyChange={setLatexRowsOnly}
              />
            )}
            {sidebarOpen && (
              <ErrorSidebar
                errors={errors}
                onCopy={(raw) => void handleCopy(raw)}
                copiedLatex={copiedLatex}
                onNavigateError={content.kind === 'spreadsheet' ? handleNavigateError : undefined}
              />
            )}
            {isLoading && (
              <div className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300" role="status">
                <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
                Checking file…
              </div>
            )}
          </div>
        ) : (
          <DropZone onOpen={() => void handleOpen()} isDragging={isDragging} />
        )}
      </main>
      {!fileSource && !isLoading && <Footer />}

      <input
        ref={inputRef}
        type="file"
        accept=".docx,.xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
        className="sr-only"
        aria-label="Choose a document or spreadsheet"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void handleFile(file)
          event.target.value = ''
        }}
      />
      {isDragging && (
        <div className="pointer-events-none fixed inset-3 z-50 flex items-center justify-center rounded-2xl border-2 border-dashed border-blue-500 bg-blue-50/90 text-center dark:bg-slate-900/90">
          <div>
            <FileUpOverlay />
            <p className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">Drop a supported file to open</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Your document stays on this device</p>
          </div>
        </div>
      )}
      <Toast message={toastMessage} onDismiss={() => setToastMessage('')} />
    </div>
  )
}

function FileUpOverlay() {
  return <span className="inline-flex size-14 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><FileUp size={25} aria-hidden="true" /></span>
}

export default App
