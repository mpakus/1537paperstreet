// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest'
import syntaxCss from '../styles/syntax.css?raw'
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

it('shares preview palette rules with Ruby fences', async () => {
  const style = document.createElement('style')
  style.textContent = syntaxCss
  document.head.append(style)
  const host = document.createElement('div')
  const editor = createMarkdownEditor(host, {
    doc: '```ruby\nclass Greeter\n  def count\n    n = 42 # items\n    "hello"\n  end\nend\n```',
    fileName: 'notes.md',
    writable: true,
    spellcheck: false,
    lineNumbers: false,
    softWrap: false,
    indentUnit: 2,
    onChange() {},
  })
  const preview = document.createElement('div')
  preview.className = 'preview'
  document.body.append(host, preview)
  try {
    await vi.waitFor(
      () => expect(host.querySelector('.cm-code-num')).toBeTruthy(),
      { timeout: 4000 },
    )
    for (const [text, scope] of [
      ['class', 'syntax-keyword'],
      ['Greeter', 'syntax-entity syntax-name syntax-class'],
      ['=', 'syntax-keyword syntax-operator'],
      ['42', 'syntax-constant syntax-numeric'],
      ['# items', 'syntax-comment'],
      ['"hello"', 'syntax-string syntax-quoted'],
    ]) {
      const token = Array.from(host.querySelectorAll('.cm-md-code')).find(
        (span) => span.textContent === text,
      )
      expect(token, text).toBeTruthy()
      const reference = document.createElement('span')
      reference.className = scope
      preview.append(reference)
      expect(
        Array.from(style.sheet!.cssRules).some(
          (rule) =>
            rule instanceof CSSStyleRule &&
            reference.matches(rule.selectorText) &&
            token!.matches(rule.selectorText),
        ),
        text,
      ).toBe(true)
    }
  } finally {
    editor.destroy()
    host.remove()
    preview.remove()
    style.remove()
  }
})
