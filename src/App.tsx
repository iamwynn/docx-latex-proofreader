import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, FileUp, LoaderCircle, X } from 'lucide-react'
import type { DragEvent } from 'react'
import { DocumentViewer } from './components/DocumentViewer'
import { DropZone } from './components/DropZone'
import { ErrorSidebar } from './components/ErrorSidebar'
import { Footer } from './components/Footer'
import { Toast } from './components/Toast'
import { Toolbar } from './components/Toolbar'
import { processDocx } from './utils/docxMathProcessor'
import type { FileSourceState, ProcessedDocument } from './types/docx'

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

function isEditableTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (
    target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
  )
}

function isDocx(file: File): boolean {
  return file.name.toLowerCase().endsWith('.docx')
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
  const [document, setDocument] = useState<ProcessedDocument | null>(null)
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
    if (!isDocx(file)) {
      setErrorMessage('Please choose a Microsoft Word .docx document.')
      return
    }

    const operationId = ++documentOperationRef.current
    setErrorMessage('')
    setIsLoading(true)
    const scrollContainer = window.document.getElementById('document-scroll')
    const previousScrollTop = scrollContainer?.scrollTop ?? 0
    try {
      const buffer = await file.arrayBuffer()
      const processed = await processDocx(buffer)
      if (operationId !== documentOperationRef.current) return
      setFileSource({ file, handle, source })
      setDocument(processed)
      setLastChecked(new Date())
      requestAnimationFrame(() => {
        const nextScrollContainer = window.document.getElementById('document-scroll')
        if (nextScrollContainer) nextScrollContainer.scrollTop = previousScrollTop
      })
    } catch (error) {
      if (operationId !== documentOperationRef.current) return
      const details = error instanceof Error ? error.message : 'The document could not be read.'
      setErrorMessage(`Unable to open this document. It may be damaged, password-protected, or currently unavailable. ${details}`)
    } finally {
      if (operationId === documentOperationRef.current) setIsLoading(false)
    }
  }, [])

  const handleCloseFile = useCallback(() => {
    documentOperationRef.current += 1
    setFileSource(null)
    setDocument(null)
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
        types: [{ description: 'Microsoft Word document', accept: { [DOCX_MIME]: ['.docx'] } }],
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
        setErrorMessage('Read access was not granted. Reopen the document and allow read access to enable reload.')
        return
      }
      const freshFile = await fileSource.handle.getFile()
      const processed = await processDocx(await freshFile.arrayBuffer())
      if (operationId !== documentOperationRef.current) return
      setFileSource({ ...fileSource, file: freshFile })
      setDocument(processed)
      setLastChecked(new Date())
      requestAnimationFrame(() => {
        const nextScrollContainer = window.document.getElementById('document-scroll')
        if (nextScrollContainer) nextScrollContainer.scrollTop = previousScrollTop
      })
      showToast('Document reloaded and checked.')
    } catch (error) {
      if (operationId !== documentOperationRef.current) return
      const details = error instanceof Error ? error.message : 'The document could not be read.'
      setErrorMessage(`Unable to reload this document. Check that it is still available and not locked by another application. ${details}`)
    } finally {
      if (operationId === documentOperationRef.current) setIsLoading(false)
    }
  }, [fileSource, isLoading, showToast])

  const handleFile = useCallback((file: File) => loadFile(file, 'fallback', null), [loadFile])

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
    if (file) void handleFile(file)
  }

  return (
    <div
      className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100"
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
        totalMathCount={document?.totalMathCount ?? 0}
        errorCount={document?.errors.length ?? 0}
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

      {errorMessage && (
        <div className="mx-auto mt-4 flex max-w-5xl items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-950 dark:bg-red-950/40 dark:text-red-200" role="alert">
          <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="flex-1 leading-6">{errorMessage}</p>
          <button type="button" className="icon-button -mr-1 -mt-1" aria-label="Dismiss error" onClick={() => setErrorMessage('')}>
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      {isLoading && !document && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/15 backdrop-blur-[2px]" role="status" aria-live="polite">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-medium text-slate-700 shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
            <LoaderCircle size={18} className="animate-spin text-blue-700 dark:text-blue-300" aria-hidden="true" />
            Reading and checking your document…
          </div>
        </div>
      )}

      {document && fileSource ? (
        <main className="flex min-h-0 flex-1 flex-col md:flex-row md:overflow-hidden">
          <DocumentViewer html={document.html} onCopy={(raw) => void handleCopy(raw)} />
          {sidebarOpen && <ErrorSidebar errors={document.errors} onCopy={(raw) => void handleCopy(raw)} copiedLatex={copiedLatex} />}
          {isLoading && (
            <div className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300" role="status">
              <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
              Checking document…
            </div>
          )}
        </main>
      ) : (
        <DropZone onOpen={() => void handleOpen()} isDragging={isDragging} />
      )}
      <Footer />

      <input
        ref={inputRef}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="sr-only"
        aria-label="Choose a Word document"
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
            <p className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">Drop your .docx file to open</p>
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
