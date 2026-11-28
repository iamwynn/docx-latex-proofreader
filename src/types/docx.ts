export type FileSystemPermissionState = 'granted' | 'denied' | 'prompt'

export interface MathErrorItem {
  id: string
  index: number
  rawLatex: string
  message: string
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
