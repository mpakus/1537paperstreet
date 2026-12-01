import { jsonParseLinter } from '@codemirror/lang-json'
import {
  indentUnit,
  language as activeLanguage,
  syntaxHighlighting,
} from '@codemirror/language'
import { linter, lintGutter } from '@codemirror/lint'
import {
  defaultKeymap,
  history,
  historyKeymap,
  isolateHistory,
  undo,
  redo,
} from '@codemirror/commands'
import {
  Compartment,
  EditorState,
  StateEffect,
  type Extension,
} from '@codemirror/state'
import {
  drawSelection,
  dropCursor,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view'

import { isMarkdownPath } from '../lib/tree'
import { errorMessage, textLint } from '../lib/ipc'
import { languageSupport } from './catalog'
import {
  codeHighlightStyle,
  embeddedCodeHighlightStyle,
  markdownHighlightStyle,
} from './highlight'
import { usesConfigLinter, usesJsonLinter, usesSyntaxLinter } from './language'
import { lineSelectionKeys } from './line-selection'
import { syntaxErrors } from './lint'
import type { MarkdownEditor, MarkdownEditorOptions } from './types'

export type { MarkdownEditor, MarkdownEditorOptions }

const editorTheme = EditorView.theme({
  '&': {
    height: '100%',
    backgroundColor: 'var(--bg)',
    color: 'var(--fg)',
    fontFamily: 'var(--font-body)',
    fontSize: 'var(--font-size)',
    lineHeight: 'var(--line-height)',
  },
  '&.cm-focused': {
    outline: 'none',
  },
  '.cm-scroller': {
    fontFamily: 'var(--font-body)',
    lineHeight: 'inherit',
  },
  '.cm-content': {
    caretColor: 'var(--ed-cursor)',
    padding: 'var(--space-6) var(--space-4)',
  },
  '.cm-line': {
    padding: '0',
  },
  '.cm-cursor, .cm-dropCursor': {
    borderLeftColor: 'var(--ed-cursor)',
  },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground':
    {
      backgroundColor: 'var(--ed-sel)',
    },
  '.cm-activeLine': {
    backgroundColor: 'var(--ed-active-line)',
  },
  '&[data-selecting] .cm-activeLine': {
    backgroundColor: 'transparent',
  },
  '.cm-gutters': {
    backgroundColor: 'var(--bg)',
    color: 'var(--ed-syntax)',
    border: 'none',
  },
  '.cm-activeLineGutter': {
    backgroundColor: 'var(--ed-active-line)',
    color: 'var(--fg-muted)',
  },
})

function clamp(value: number, max: number): number {
  return Math.max(0, Math.min(max, value))
}

function indentExtension(spaces: number) {
  const count = Math.max(1, Math.min(8, Math.round(spaces) || 2))
  return [EditorState.tabSize.of(count), indentUnit.of(' '.repeat(count))]
}

function lineNumberExtension(on: boolean) {
  return on ? [lineNumbers(), highlightActiveLineGutter()] : []
}

function wrapExtension(on: boolean) {
  return on ? EditorView.lineWrapping : []
}

function spellcheckAttributes(on: boolean, fileName: string) {
  return EditorView.contentAttributes.of({
    'aria-label': isMarkdownPath(fileName) ? 'Markdown source' : 'Source',
    spellcheck: on ? 'true' : 'false',
  })
}

function highlightExtension(fileName: string): Extension {
  return isMarkdownPath(fileName)
    ? [
        syntaxHighlighting(markdownHighlightStyle),
        syntaxHighlighting(embeddedCodeHighlightStyle),
      ]
    : syntaxHighlighting(codeHighlightStyle)
}

function lintExtension(fileName: string): Extension {
  if (usesJsonLinter(fileName)) {
    return linter(jsonParseLinter())
  }
  if (usesConfigLinter(fileName)) {
    return linter(async (view) => {
      const doc = view.state.doc
      try {
        const diagnostics = await textLint(fileName, doc.toString())
        return diagnostics.map(({ line, message }) => {
          const { from, to } = doc.line(Math.max(1, Math.min(line, doc.lines)))
          return { from, to, severity: 'error', message }
        })
      } catch (cause) {
        return [
          { from: 0, to: 0, severity: 'warning', message: errorMessage(cause) },
        ]
      }
    })
  }
  if (usesSyntaxLinter(fileName)) {
    return linter((view) => syntaxErrors(view.state))
  }
  return []
}

/**
 * Creates a CodeMirror source editor. Call only after a dynamic import so
 * Preview-only sessions never load the editor chunk.
 */
export function createMarkdownEditor(
  parent: HTMLElement,
  options: MarkdownEditorOptions,
): MarkdownEditor {
  const writable = new Compartment()
  const numbers = new Compartment()
  const wrap = new Compartment()
  const indent = new Compartment()
  const attrs = new Compartment()
  const language = new Compartment()
  const highlighting = new Compartment()
  const lint = new Compartment()
  let currentFileName = options.fileName ?? ''
  let spellcheckOn = options.spellcheck
  let languageGen = 0

  const initialLanguage = languageSupport(currentFileName)
  const extensions = [
    history(),
    drawSelection(),
    dropCursor(),
    highlightActiveLine(),
    keymap.of([...lineSelectionKeys, ...defaultKeymap, ...historyKeymap]),
    lintGutter(),
    language.of(initialLanguage instanceof Promise ? [] : initialLanguage),
    highlighting.of(highlightExtension(currentFileName)),
    lint.of(lintExtension(currentFileName)),
    editorTheme,
    EditorView.editorAttributes.of((view) =>
      view.state.selection.ranges.some((range) => !range.empty)
        ? { 'data-selecting': 'true' }
        : null,
    ),
    writable.of(EditorState.readOnly.of(!options.writable)),
    numbers.of(lineNumberExtension(options.lineNumbers)),
    wrap.of(wrapExtension(options.softWrap)),
    indent.of(indentExtension(options.indentUnit)),
    attrs.of(spellcheckAttributes(spellcheckOn, currentFileName)),
  ]
  const cached = options.position?.parsed
  const position =
    cached && cached.doc.toString() !== options.doc
      ? undefined
      : options.position
  const selection = position?.selection
  const state =
    cached && position
      ? cached.update({
          effects: StateEffect.reconfigure.of(extensions),
          selection,
        }).state
      : EditorState.create({ doc: options.doc, selection, extensions })

  const { onChange } = options
  const view = new EditorView({
    parent,
    state,
    scrollTo: position?.scroll,
    dispatchTransactions(transactions, editor) {
      editor.update(transactions)
      if (transactions.some((tr) => tr.docChanged))
        onChange(editor.state.doc.toString())
    },
  })

  // Flush CodeMirror's first layout while mounting a restored, visible pane.
  // Its scroll target otherwise takes effect in the next animation frame.
  if (position && view.scrollDOM.clientHeight) view.lineBlockAtHeight(0)

  function setDoc(text: string, isolated = false) {
    if (view.state.doc.toString() === text) {
      return
    }
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: text },
      annotations: isolated ? isolateHistory.of('full') : [],
    })
  }

  function applyFileName(fileName: string) {
    currentFileName = fileName
    const support = languageSupport(fileName)
    languageGen++
    view.dispatch({
      effects: [
        language.reconfigure(support instanceof Promise ? [] : support),
        highlighting.reconfigure(highlightExtension(fileName)),
        lint.reconfigure(lintExtension(fileName)),
        attrs.reconfigure(spellcheckAttributes(spellcheckOn, fileName)),
      ],
    })
    if (support instanceof Promise) finishLanguageLoad(support)
  }

  function finishLanguageLoad(pending: Promise<Extension>) {
    const gen = languageGen
    void pending.then((support) => {
      if (gen !== languageGen) {
        return
      }
      view.dispatch({
        effects: language.reconfigure(support),
      })
    })
  }

  if (initialLanguage instanceof Promise) finishLanguageLoad(initialLanguage)

  return {
    setDoc,
    undo: () => undo(view),
    redo: () => redo(view),
    setFileName(next) {
      if (next === currentFileName) {
        return
      }
      applyFileName(next)
    },
    setWritable(on) {
      view.dispatch({
        effects: writable.reconfigure(EditorState.readOnly.of(!on)),
      })
    },
    setSpellcheck(on) {
      spellcheckOn = on
      view.dispatch({
        effects: attrs.reconfigure(spellcheckAttributes(on, currentFileName)),
      })
    },
    setLineNumbers(on) {
      view.dispatch({
        effects: numbers.reconfigure(lineNumberExtension(on)),
      })
    },
    setSoftWrap(on) {
      view.dispatch({
        effects: wrap.reconfigure(wrapExtension(on)),
      })
    },
    setIndentUnit(spaces) {
      view.dispatch({
        effects: indent.reconfigure(indentExtension(spaces)),
      })
    },
    position() {
      const state = view.state
      const parser = state.facet(activeLanguage)
      return {
        selection: state.selection,
        scroll: view.scrollSnapshot(),
        parsed: parser
          ? state.update({ effects: StateEffect.reconfigure.of(parser) }).state
          : undefined,
      }
    },
    selection() {
      const range = view.state.selection.main
      return { start: range.from, end: range.to }
    },
    activeSourceLine() {
      return view.hasFocus
        ? {
            line: view.state.doc.lineAt(view.state.selection.main.head).number,
            lines: view.state.doc.lines,
          }
        : null
    },
    setTextAndSelection(text, start, end) {
      const length = text.length
      const from = clamp(start, length)
      const to = clamp(end, length)
      const current = view.state.doc.toString()
      view.dispatch({
        ...(current === text
          ? {}
          : { changes: { from: 0, to: view.state.doc.length, insert: text } }),
        selection: { anchor: from, head: to },
        scrollIntoView: true,
      })
    },
    scrollToLine(line) {
      const count = view.state.doc.lines
      const lineNo = Math.min(count, Math.max(1, Math.floor(line)))
      const pos = view.state.doc.line(lineNo).from
      view.dispatch({
        selection: { anchor: pos },
        effects: EditorView.scrollIntoView(pos, { y: 'start' }),
      })
      view.focus()
    },
    focus() {
      view.focus()
    },
    refresh() {
      view.requestMeasure()
    },
    destroy() {
      languageGen += 1
      view.destroy()
    },
  }
}
