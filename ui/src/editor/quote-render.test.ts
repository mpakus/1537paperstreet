// @vitest-environment happy-dom
import { forceParsing, syntaxTreeAvailable } from '@codemirror/language'
import { EditorView } from '@codemirror/view'
import { expect, it } from 'vitest'
import { createMarkdownEditor } from './setup'

it('styles a Markdown quote and its inline code in the initial editor DOM', () => {
  const host = document.createElement('div')
  const editor = createMarkdownEditor(host, {
    doc: '> A quote with `inline code`.',
    fileName: 'note.md',
    writable: true,
    spellcheck: false,
    lineNumbers: false,
    softWrap: true,
    indentUnit: 2,
    onChange() {},
  })
  try {
    const styledText = (selector: string) =>
      Array.from(
        host.querySelectorAll(selector),
        (span) => span.textContent,
      ).join('')
    expect(styledText('.cm-md-quote')).toContain('A quote')
    expect(styledText('.cm-md-code')).toContain('inline code')
  } finally {
    editor.destroy()
  }
})

it('restores highlighting beyond the initial parse window when reopening a tab', () => {
  const host = document.createElement('div')
  const options = {
    doc: '> A quote with inline text.\n\n'.repeat(1500),
    fileName: 'large.md',
    writable: true,
    spellcheck: false,
    lineNumbers: false,
    softWrap: true,
    indentUnit: 2,
    onChange() {},
  }
  const view = () => EditorView.findFromDOM(host.querySelector('.cm-content')!)!
  let editor = createMarkdownEditor(host, options)
  try {
    expect(forceParsing(view(), options.doc.length, 1000)).toBe(true)
    const position = editor.position()
    editor.destroy()
    editor = createMarkdownEditor(host, { ...options, position })
    expect(syntaxTreeAvailable(view().state, options.doc.length)).toBe(true)

    editor.destroy()
    editor = createMarkdownEditor(host, {
      ...options,
      doc: 'Replaced on disk',
      position,
    })
    expect(view().state.doc.toString()).toBe('Replaced on disk')
  } finally {
    editor.destroy()
  }
})
