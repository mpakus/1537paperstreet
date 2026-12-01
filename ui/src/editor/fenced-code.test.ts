// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest'
import { createMarkdownEditor } from './setup'

it('colors labeled fences and updates their highlighting when edited', async () => {
  const host = document.createElement('div')
  const doc = [
    '# Notes',
    '```JS example',
    'const answer = "yes"',
    '```',
    '~~~elixir',
    'def answer, do: 42',
    '~~~',
    '```',
    'const plain = 0',
    '```',
    'An `inline` example.',
  ].join('\n')
  const onChange = vi.fn()
  const editor = createMarkdownEditor(host, {
    doc,
    fileName: 'notes.md',
    writable: true,
    spellcheck: false,
    lineNumbers: false,
    softWrap: false,
    indentUnit: 2,
    onChange,
  })
  const tokens = (selector: string) =>
    Array.from(host.querySelectorAll(selector), (span) => span.textContent)
  try {
    await vi.waitFor(
      () =>
        expect(tokens('.cm-code-kw')).toEqual(
          expect.arrayContaining(['const', 'def']),
        ),
      { timeout: 4000 },
    )
    expect(tokens('.cm-code-str')).toContain('"yes"')
    expect(tokens('.cm-code-num')).toContain('42')
    expect(tokens('.cm-md-code')).toContain('const plain = 0')
    expect(tokens('.cm-md-heading').join('')).toContain('Notes')
    expect(tokens('.cm-md-code').join('')).toContain('inline')
    expect(onChange).not.toHaveBeenCalled()

    editor.setDoc(doc.replace('JS example', 'unknown-language'))
    expect(tokens('.cm-code-kw')).not.toContain('const')
    expect(tokens('.cm-md-code')).toContain('const answer = "yes"')
  } finally {
    editor.destroy()
  }
})
