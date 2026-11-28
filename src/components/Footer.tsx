import { BriefcaseBusiness, CodeXml } from 'lucide-react'

export function Footer() {
  return (
    <footer className="shrink-0 border-t border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Built by <span className="font-medium text-slate-700 dark:text-slate-200">Win Min Thant (Wynn)</span>
        </p>
        <nav className="flex items-center gap-1" aria-label="Developer profiles">
          <a
            href="https://github.com/iamwynn"
            target="_blank"
            rel="noopener noreferrer"
            className="icon-button"
            aria-label="Win Min Thant on GitHub"
          >
            <CodeXml size={16} aria-hidden="true" />
          </a>
          <a
            href="https://www.linkedin.com/in/iamwynn"
            target="_blank"
            rel="noopener noreferrer"
            className="icon-button"
            aria-label="Win Min Thant on LinkedIn"
          >
            <BriefcaseBusiness size={16} aria-hidden="true" />
          </a>
        </nav>
      </div>
    </footer>
  )
}
