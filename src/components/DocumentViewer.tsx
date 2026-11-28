import { useEffect, useRef } from 'react'
import type { ClipboardEvent, KeyboardEvent } from 'react'

interface DocumentViewerProps {
  html: string
  onCopy: (rawLatex: string) => void
}

export function DocumentViewer({ html, onCopy }: DocumentViewerProps) {
  const documentRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const container = documentRef.current
    if (!container) return
    const handleClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      const math = target.closest<HTMLElement>('.math-interactive')
      if (!math) return
      onCopy(math.dataset.rawLatex ?? '')
      math.classList.add('math-copied')
      window.setTimeout(() => math.classList.remove('math-copied'), 1000)
    }
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof Element) {
        const math = event.target.closest<HTMLElement>('.math-interactive')
        if (math) {
          event.preventDefault()
          onCopy(math.dataset.rawLatex ?? '')
          math.classList.add('math-copied')
          window.setTimeout(() => math.classList.remove('math-copied'), 1000)
        }
      }
    }
    container.addEventListener('click', handleClick)
    container.addEventListener('keydown', handleKeyDown)
    return () => {
      container.removeEventListener('click', handleClick)
      container.removeEventListener('keydown', handleKeyDown)
    }
  }, [html, onCopy])

  const handleCopyEvent = (event: ClipboardEvent<HTMLElement>) => {
    const selection = window.getSelection()
    if (selection?.toString()) return
    const target = event.target
    if (target instanceof Element && target.closest('.math-interactive')) event.preventDefault()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c') {
      const target = event.target
      if (target instanceof Element && target.closest('.math-interactive')) {
        const raw = target.closest<HTMLElement>('.math-interactive')?.dataset.rawLatex
        if (raw) {
          event.preventDefault()
          onCopy(raw)
        }
      }
    }
  }

  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-8 sm:px-8 lg:px-10" id="document-scroll">
      <article
        ref={documentRef}
        className="docx-content mx-auto min-h-[70vh] max-w-4xl rounded-xl border border-slate-200 bg-white px-6 py-10 shadow-sm sm:px-12 sm:py-14 dark:border-slate-800 dark:bg-slate-900"
        onCopy={handleCopyEvent}
        onKeyDown={handleKeyDown}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  )
}
