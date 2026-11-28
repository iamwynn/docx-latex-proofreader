# Docx LaTeX Proofreader

A 100% client-side web application for visually proofreading raw LaTeX expressions (`$...$` and `$$...$$`) inside Microsoft Word (`.docx`) files without converting or modifying the source document.

Built specifically for non-technical data entry and editorial workflows: open a `.docx` file, inspect rendered math formulas and KaTeX syntax errors instantly, click any formula to copy its exact raw LaTeX string for `Ctrl+F` lookup in Word, save your edits, and reload in one click.

## Features

- **Zero Backend / Privacy-First:** Files are processed entirely in browser memory using `mammoth.js` and `KaTeX`. Nothing is ever uploaded to a server.
- **Word XML Split Normalization:** Automatically merges fragmented Word XML text runs (`<w:t>`) so split raw LaTeX delimiters render cleanly.
- **Click-to-Copy Exact Raw LaTeX:** Click any rendered math formula to copy its exact original `$...$` or `$$...$$` source string (including delimiters) for instant `Ctrl+F` search in Microsoft Word.
- **Syntax Error Inspector:** Detects KaTeX syntax errors, displays a live error count badge, and lets you jump directly to any broken expression in the document.
- **One-Click Live Reload:** Uses the browser File System Access API (`showOpenFilePicker`) in Chrome and Edge so you can edit and save (`Ctrl+S`) in Word and reload changes immediately without re-selecting the file.
- **Light & Dark Theme:** High-contrast paper mode for extended proofreading and full dark mode support.

## Tech Stack

- **Framework:** React + TypeScript + Vite
- **Styling:** Tailwind CSS v4
- **DOCX Parser:** `mammoth`
- **Math Renderer:** `katex`
- **Icons:** `lucide-react`

## Getting Started

### Prerequisites

- Node.js 18+

### Installation & Local Development

```bash
git clone [https://github.com/iamwynn/docx-latex-proofreader.git](https://github.com/iamwynn/docx-latex-proofreader.git)
cd docx-latex-proofreader
npm install
npm run dev
```
Open http://localhost:5173 in Google Chrome or Microsoft Edge.

Production Build

```bash
npm run build
```
Proofreading Workflow
Click Open .docx (or drag and drop a .docx file) in Chrome or Edge.

Review all rendered inline (`$...$`) and display (`$$...$$`) formulas, or inspect flagged items in the Error Inspector sidebar.

Click any formula on the page to copy its raw LaTeX string to your clipboard.

Paste (**Ctrl+F -> Ctrl+V**) in Microsoft Word to locate and fix the typo, then save (**Ctrl+S**).

Click Reload in the web app to verify the updated formula immediately.

Author
**Win Min Thant (Wynn)**

**GitHub**: ```@iamwynn```

License
MIT
