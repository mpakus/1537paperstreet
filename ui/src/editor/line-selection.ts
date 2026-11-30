import {
  countColumn,
  EditorSelection,
  findColumn,
  type SelectionRange,
} from '@codemirror/state'
import { Direction, type EditorView, type KeyBinding } from '@codemirror/view'

// CodeMirror's vertical goal is a pixel coordinate. Keep the text column
// separately so crossing a short line doesn't change the goal for later keys.
const columns = new WeakMap<SelectionRange, number>()

function extend(
  view: EditorView,
  move: (range: SelectionRange) => SelectionRange,
) {
  const current = view.state.selection
  view.dispatch({
    selection: EditorSelection.create(
      current.ranges.map(move),
      current.mainIndex,
    ),
    scrollIntoView: true,
    userEvent: 'select',
  })
  return true
}

function extendRow(view: EditorView, down: boolean) {
  return extend(view, (range) => {
    const next = view.moveVertically(range, down)
    const start = view.moveToLineBoundary(range, false).head
    const nextStart = view.moveToLineBoundary(next, false).head
    const { state } = view
    const column =
      columns.get(range) ??
      countColumn(state.sliceDoc(start, range.head), state.tabSize)
    let head = next.head
    let assoc = next.assoc
    if (start !== nextStart) {
      const end = view.moveToLineBoundary(next, true).head
      head =
        nextStart +
        findColumn(state.sliceDoc(nextStart, end), column, state.tabSize)
      assoc = head === nextStart ? 1 : head === end ? -1 : 0
    }
    const selected = EditorSelection.range(
      range.anchor,
      head,
      next.goalColumn,
      next.bidiLevel ?? undefined,
      assoc,
    )
    columns.set(selected, column)
    return selected
  })
}

function extendToEdge(view: EditorView, side: 'start' | 'left' | 'right') {
  return extend(view, (range) => {
    const forward =
      side !== 'start' &&
      (side === 'right') ===
        (view.textDirectionAt(range.head) === Direction.LTR)
    const edge = view.moveToLineBoundary(range, forward)
    return EditorSelection.range(
      range.anchor,
      edge.head,
      undefined,
      undefined,
      edge.assoc,
    )
  })
}

export const lineSelectionKeys: readonly KeyBinding[] = [
  { key: 'Shift-ArrowUp', run: (view) => extendRow(view, false) },
  { key: 'Shift-ArrowDown', run: (view) => extendRow(view, true) },
  { key: 'Shift-Home', run: (view) => extendToEdge(view, 'start') },
  { mac: 'Shift-Cmd-ArrowLeft', run: (view) => extendToEdge(view, 'left') },
  { mac: 'Shift-Cmd-ArrowRight', run: (view) => extendToEdge(view, 'right') },
]
