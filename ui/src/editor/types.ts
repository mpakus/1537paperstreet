import type { EditorSelection, EditorState } from '@codemirror/state'
import type { EditorView } from '@codemirror/view'

/** In-memory position for an open source document. */
export type EditorPosition = {
  /** Parser state for the matching open buffer. Never serialized. */
  parsed?: EditorState
  selection: EditorSelection
  scroll: ReturnType<EditorView['scrollSnapshot']>
}

/** Options for the lazily created source editor. */
export type MarkdownEditorOptions = {
  position?: EditorPosition
  doc: string
  fileName?: string
  writable: boolean
  spellcheck: boolean
  lineNumbers: boolean
  softWrap: boolean
  indentUnit: number
  onChange: (text: string) => void
}

/** Imperative handle used by the toolbar and formatting commands. */
export type MarkdownEditor = {
  setDoc: (text: string, isolated?: boolean) => void
  /** Undo/redo also serve formatting actions made from Preview. */
  undo: () => boolean
  redo: () => boolean
  setFileName: (fileName: string) => void
  setWritable: (writable: boolean) => void
  setSpellcheck: (on: boolean) => void
  setLineNumbers: (on: boolean) => void
  setSoftWrap: (on: boolean) => void
  setIndentUnit: (spaces: number) => void
  position: () => EditorPosition
  selection: () => { start: number; end: number }
  /** Active cursor line and document length; null while focus is elsewhere. */
  activeSourceLine: () => { line: number; lines: number } | null
  setTextAndSelection: (text: string, start: number, end: number) => void
  /** Focuses the cursor at the start of a one-based line and scrolls it to the top. */
  scrollToLine: (line: number) => void
  focus: () => void
  refresh: () => void
  destroy: () => void
}
