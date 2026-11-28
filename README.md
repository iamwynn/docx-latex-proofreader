# Docx LaTeX Proofreader

A 100% client-side web application for visually proofreading raw LaTeX expressions (`$...$` and `$$...$$`) inside Microsoft Word (`.docx`) documents and Excel (`.xlsx`, `.xls`) or CSV (`.csv`) spreadsheets without converting or modifying the source file.

Open a supported file, inspect rendered math formulas and KaTeX syntax errors instantly, click any formula to copy its exact raw LaTeX string for `Ctrl+F` lookup, save your edits, and reload in one click.

## Features

- **Zero Backend / Privacy-First:** Files are processed entirely in browser memory using Mammoth, SheetJS, and KaTeX. Nothing is ever uploaded to a server.
- **Word XML Split Normalization:** Automatically merges fragmented Word XML text runs (`<w:t>`) so split raw LaTeX delimiters render cleanly.
- **Spreadsheet Review:** Displays every workbook sheet in a scrollable grid, trims unused trailing rows and columns, and reports formula errors with their sheet and cell coordinates. Use **LaTeX only** to focus on formula rows. SheetJS is loaded only when a spreadsheet is opened.
- **Click-to-Copy Exact Raw LaTeX:** Click any rendered math formula to copy its exact original `$...$` or `$$...$$` source string (including delimiters) for instant `Ctrl+F` search in Microsoft Word.
- **Syntax Error Inspector:** Detects KaTeX syntax errors, displays a live error count badge, and lets you jump directly to any broken expression in a document or spreadsheet cell.
- **One-Click Live Reload:** Uses the browser File System Access API (`showOpenFilePicker`) in Chrome and Edge so you can edit and save (`Ctrl+S`) in Word, Excel, or LibreOffice Calc and reload changes immediately without re-selecting the file.
- **Light & Dark Theme:** High-contrast paper mode for extended proofreading and full dark mode support.

## Tech Stack

- **Framework:** React + TypeScript + Vite
- **Styling:** Tailwind CSS v4
- **DOCX Parser:** `mammoth`
- **Spreadsheet Parser:** `xlsx` (SheetJS, lazy-loaded)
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
Click Open file (or drag and drop a `.docx`, `.xlsx`, `.xls`, or `.csv` file) in Chrome or Edge.

Review all rendered inline (`$...$`) and display (`$$...$$`) formulas. In workbooks, use the sheet tabs to switch worksheets. Select a flagged item in the Error Inspector sidebar to jump to the broken formula or spreadsheet cell.

Click any formula to copy its raw LaTeX string to your clipboard.

Paste (**Ctrl+F -> Ctrl+V**) in Word, Excel, or Calc to locate and fix the typo, then save (**Ctrl+S**).

Click Reload in the web app to verify the updated formula immediately.

Author
**Win Min Thant (Wynn)**

**GitHub**: ```@iamwynn```

License
MIT
