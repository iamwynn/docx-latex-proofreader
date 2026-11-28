# Docx LaTeX Proofreader

A browser-based proofreading workspace for Word documents containing raw LaTeX. Open a `.docx` file, review its rendered formulas, copy any formula's exact source, correct it in Word, save, and reload to verify the changes.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`; run the configured lint checks with `npm run lint`.

## Use

1. Select or drop a `.docx` file into the workspace.
2. Click a rendered formula to copy its original LaTeX delimiters and source.
3. Find and correct that source in Word, save the document, then select **Reload** in the workspace. Press `R` outside text-entry controls to reload.

The File System Access API enables reloading the same file in supported browsers. Other browsers use the standard file input, where **Reload** is disabled; reopen the saved document to review changes.

## Privacy and compatibility

Document reading, conversion, formula rendering, and copying happen in the browser. Files are not sent to a server. File System Access API support depends on the browser and secure-context requirements; drag-and-drop and the standard `.docx` file input provide the fallback.
