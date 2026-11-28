export type FileSystemPermissionState = 'granted' | 'denied' | 'prompt'

export interface MathErrorItem {
  id: string
  index: number
  rawLatex: string
  message: string
  location?: string
  sheetName?: string
}

export interface SpreadsheetCell {
  address: string
  text: string
  html: string
  hasMath: boolean
}

export interface SpreadsheetRow {
  index: number
  cells: SpreadsheetCell[]
  hasMath: boolean
}

export interface SpreadsheetSheet {
  name: string
  rows: SpreadsheetRow[]
  columnCount: number
  startRow: number
  startColumn: number
}

export interface ProcessedSpreadsheet {
  sheets: SpreadsheetSheet[]
  errors: MathErrorItem[]
  totalMathCount: number
}

export interface ProcessedDocument {
  html: string
  errors: MathErrorItem[]
  totalMathCount: number
}

export interface FileSystemFileHandleLike {
  getFile(): Promise<File>
  queryPermission?(descriptor: { mode: 'read' }): Promise<FileSystemPermissionState>
  requestPermission?(descriptor: { mode: 'read' }): Promise<FileSystemPermissionState>
}

export interface FileSourceState {
  file: File
  handle: FileSystemFileHandleLike | null
  source: 'file-system' | 'fallback'
}

declare global {
  interface Window {
    showOpenFilePicker?: (options?: {
      types?: Array<{
        description?: string
        accept: Record<string, string[]>
      }>
      multiple?: boolean
    }) => Promise<FileSystemFileHandleLike[]>
  }
}
