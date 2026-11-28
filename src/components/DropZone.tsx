import { FileUp, FileText, MousePointer2, RefreshCw } from 'lucide-react'

interface DropZoneProps {
  onOpen: () => void
  isDragging: boolean
}

export function DropZone({ onOpen, isDragging }: DropZoneProps) {
  return (
    <section className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-5 py-8">
      <section
        className={`w-full max-w-[760px] rounded-2xl border bg-white px-6 py-10 text-center shadow-sm transition-colors sm:px-12 sm:py-14 dark:bg-slate-900 ${isDragging ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/20' : 'border-slate-200 dark:border-slate-800'}`}
      >
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
          <FileUp size={28} strokeWidth={1.7} aria-hidden="true" />
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700 dark:text-blue-300">Document review workspace</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl dark:text-white">Instant LaTeX Viewer &amp; Document Proofreader</h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500 dark:text-slate-400">
          Review LaTeX in Word documents and spreadsheets. Render formulas, inspect syntax errors, and copy exact source to correct in your file.
        </p>

        <button type="button" onClick={onOpen} className="primary-button mt-7">
          <FileText size={17} aria-hidden="true" />
          Open a document or spreadsheet
        </button>
        <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">Your document stays on this device. Nothing is uploaded.</p>

        <div className="my-9 flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          or drop a file here
          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        </div>
        <p className="text-xs text-slate-400 dark:text-slate-500">Word .docx · Excel .xlsx/.xls · CSV .csv</p>

        <div className="mt-11 grid gap-5 border-t border-slate-100 pt-8 text-left sm:grid-cols-3 dark:border-slate-800">
          {[
            { icon: FileText, number: '01', title: 'Open your file', text: 'Choose a Word document or spreadsheet.' },
            { icon: MousePointer2, number: '02', title: 'Review each formula', text: 'Click rendered math to copy its exact source.' },
            { icon: RefreshCw, number: '03', title: 'Fix and verify', text: 'Save your changes, then reload here.' },
          ].map(({ icon: Icon, number, title, text }) => (
            <div key={number} className="flex gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <Icon size={15} aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-blue-700 dark:text-blue-300">{number}</p>
                <h2 className="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</h2>
                <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </section>
  )
}
