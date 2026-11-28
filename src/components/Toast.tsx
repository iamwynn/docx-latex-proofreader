import { Check, X } from 'lucide-react'

interface ToastProps {
  message: string
  onDismiss: () => void
}

export function Toast({ message, onDismiss }: ToastProps) {
  if (!message) return null

  return (
    <div className="toast-enter fixed bottom-5 right-5 z-50 flex max-w-[min(90vw,28rem)] items-start gap-3 rounded-xl border border-emerald-200 bg-white px-4 py-3.5 text-sm text-slate-800 shadow-xl dark:border-emerald-900 dark:bg-slate-900 dark:text-slate-100" role="status" aria-live="polite">
      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
        <Check size={14} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 break-words">{message}</span>
      <button className="icon-button -mr-1 -mt-1" type="button" onClick={onDismiss} aria-label="Dismiss notification">
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  )
}
