// @vitest-environment happy-dom
import { EditorView } from '@codemirror/view'
import { mount, unmount } from 'svelte'
import { expect, it, vi } from 'vitest'
import App from './App.svelte'
import { mockIpc, resetIpc } from './lib/ipc.mock'

vi.mock('@tauri-apps/api/app', () => ({ getVersion: async () => 'test' }))
vi.mock('@tauri-apps/api/window', () => ({
  getCurrentWindow: () => ({ setTitle: async () => {} }),
}))
vi.mock('@tauri-apps/api/event', () => ({ listen: async () => () => {} }))
vi.mock('@tauri-apps/api/webview', () => ({
  getCurrentWebview: () => ({ onDragDropEvent: async () => () => {} }),
}))

it('restores each project’s selection and preview offset for the same filename', async () => {
  Object.defineProperty(window, '__TAURI_INTERNALS__', {
    value: {},
    configurable: true,
  })
  const projects = ['one', 'two'].map((id) => ({
    id,
    path: '/' + id,
    name: id,
    available: true,
  }))
  const relPath = 'note.md'
  mockIpc({
    config_get: () => ({
      appearance: {},
      typography: {},
      window: {},
      viewer: { default_mode: 'split' },
      editor: {},
      files: {},
      updates: {},
    }),
    themes_css: () => '',
    themes_list: () => [],
    projects_list: () => ({ items: projects, total: 2 }),
    session_restore: () => ({
      project_id: 'one',
      active_rel_path: relPath,
      notices: [],
      workspace_tabs: [],
      tabs: projects.map((p) => ({
        project_id: p.id,
        rel_path: relPath,
        preview: false,
        view_mode: 'split',
      })),
    }),
    session_set: () => {},
    tree_expanded_get: () => [],
    tree_expanded_set: () => {},
    tree_read_dir: () => [],
    watch_start: () => {},
    watch_set_expanded: () => {},
    take_external_open: () => null,
    doc_open: (args) => ({
      meta: {
        projectId: args?.project_id,
        relPath,
        security: 'plain',
        writable: true,
        toc: [],
      },
      firstChunk: '<p>Preview</p>',
    }),
    doc_source: (args) => ({
      text: String(args?.project_id) + '\nsecond line',
      writable: true,
    }),
    doc_preview: () => ({ html: '<p>Preview</p>', toc: [] }),
  })
  const target = document.createElement('div')
  document.body.append(target)
  const app = mount(App, { target })
  const view = () =>
    EditorView.findFromDOM(target.querySelector('.cm-content')!)!
  const preview = () => target.querySelector<HTMLElement>('.preview')!
  async function visit(id: string) {
    const tab = target.querySelector<HTMLButtonElement>(
      `[role="tab"][title="/${id}/note.md"]`,
    )!
    tab.click()
    await vi.waitFor(() => expect(view().state.doc.line(1).text).toBe(id))
  }
  try {
    await vi.waitFor(() => expect(view().state.doc.line(1).text).toBe('one'))
    view().dispatch({ selection: { anchor: 9, head: 2 } })
    preview().scrollTop = 420
    await visit('two')
    expect(view().state.selection.main.head).toBe(0)
    view().dispatch({ selection: { anchor: 3 } })
    preview().scrollTop = 140
    await visit('one')
    expect(preview().scrollTop).toBe(420)
    expect(view().state.selection.main).toMatchObject({ anchor: 9, head: 2 })
    await visit('two')
    expect(preview().scrollTop).toBe(140)
    expect(view().state.selection.main).toMatchObject({ anchor: 3, head: 3 })
  } finally {
    await unmount(app)
    target.remove()
    resetIpc()
    Reflect.deleteProperty(window, '__TAURI_INTERNALS__')
  }
})
