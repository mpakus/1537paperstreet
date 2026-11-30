// @vitest-environment happy-dom
import { EditorSelection } from '@codemirror/state'
import { EditorView, runScopeHandlers } from '@codemirror/view'
import { expect, it, vi } from 'vitest'
import { createMarkdownEditor } from './setup'

it('signals forward and backward selections, and clears that state for a cursor', () => {
  const host = document.createElement('div')
  document.body.append(host)
  const doc = 'first line\nsecond line'
  const editor = createMarkdownEditor(host, {
    doc,
    fileName: 'note.md',
    writable: true,
    spellcheck: false,
    lineNumbers: false,
    softWrap: true,
    indentUnit: 2,
    onChange() {},
  })
  try {
    for (const [from, to] of [
      [0, doc.length],
      [doc.length, 0],
    ]) {
      editor.setTextAndSelection(doc, from, to)
      expect(editor.selection()).toEqual({ start: 0, end: doc.length })
      expect(
        host.querySelector('.cm-editor')?.hasAttribute('data-selecting'),
      ).toBe(true)
    }
    editor.setTextAndSelection(doc, 0, 0)
    expect(
      host.querySelector('.cm-editor')?.hasAttribute('data-selecting'),
    ).toBe(false)
  } finally {
    editor.destroy()
    host.remove()
  }
})

it('keeps the text column through short lines and includes indentation with Shift+Home', () => {
  const host = document.createElement('div')
  document.body.append(host)
  const doc = '    iiiiiiii\nx\n    WWWWWWWW'
  const editor = createMarkdownEditor(host, {
    doc,
    writable: true,
    spellcheck: false,
    lineNumbers: false,
    softWrap: false,
    indentUnit: 2,
    onChange() {},
  })
  try {
    const view = EditorView.findFromDOM(host.querySelector('.cm-content')!)!
    // Model the browser's pixel-based hit test in a proportional font.
    vi.spyOn(view, 'moveVertically').mockImplementation((range, down) => {
      const line = view.state.doc.lineAt(range.head)
      const next = view.state.doc.line(line.number + (down ? 1 : -1))
      return EditorSelection.cursor(next.from + Math.min(2, next.length))
    })
    const key = (key: string) => {
      runScopeHandlers(
        view,
        new KeyboardEvent('keydown', { key, shiftKey: true }),
        'editor',
      )
    }
    editor.setTextAndSelection(doc, 8, 8)
    key('ArrowDown')
    expect(view.state.selection.main).toMatchObject({
      anchor: 8,
      head: view.state.doc.line(2).to,
    })
    key('ArrowDown')
    expect(view.state.selection.main).toMatchObject({
      anchor: 8,
      head: view.state.doc.line(3).from + 8,
    })
    key('ArrowUp')
    key('ArrowUp')
    expect(editor.selection()).toEqual({ start: 8, end: 8 })
    key('Home')
    expect(view.state.selection.main).toMatchObject({ anchor: 8, head: 0 })
  } finally {
    editor.destroy()
    host.remove()
  }
})
