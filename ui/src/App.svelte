<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { SvelteMap } from 'svelte/reactivity'

  import { usesTrafficLights } from './lib/platform'

  import {
    configGet,
    configSet,
    copyConflicts,
    docOpen,
    docEncryptExisting,
    docDeleteOriginal,
    docSnapshotEncrypted,
    docUnlock,
    docLock,
    docLockAll,
    docCreateEncrypted,
    docChangePassword,
    docExportDecrypted,
    finishWindowClose,
    docPreview,
    docHighlightSource,
    docHighlight,
    docSave,
    docSource,
    docStat,
    errorMessage,
    fsCopy,
    fsCreateUntitled,
    fsMove,
    fsTransfer,
    fsTrash,
    getAppVersion,
    openFileDrop,
    takeExternalOpen,
    openExternal,
    openUrl,
    pickAndOpen,
    projectsList,
    projectsGet,
    revealInFinder,
    setWindowTitle,
    startWindowDrag,
    themesCss,
    themesList,
    textFormat,
    treeExpandedGet,
    treeExpandedSet,
    sessionRestore,
    sessionSet,
    updatesCheck,
    updatesInstall,
    updatesRelaunch,
    watchStart,
    type Config,
    type ConflictStrategy,
    type DocumentMeta,
    type DocumentSource,
    type FsChangedEvent,
    type Project,
    type ThemeInfo,
    type TreeNode,
    type UntitledKind,
    type ViewMode,
    type AgentClientEvent,
    type AgentChoice,
    type AgentPermission,
    type PromptHistoryEntry,
    agentCancel,
    agentPermissionReply,
    agentPrompt,
    agentPromptHistory,
    agentPromptHistoryClear,
    agentPromptHistoryRemove,
    agentSetModel,
    agentStart,
    dashboardGet,
    type DashboardSnapshot,
  } from './lib/ipc'
  import type { MarkdownEditor } from './editor/types'
  import { applyMarkdownCommand, toggleTaskAt } from './lib/markdown'
  import {
    mapHighlightSelection,
    type HighlightSelection,
  } from './lib/highlights'
  import { modeForTab, openSession, savedViewMode } from './lib/session'
  import type { OpenSession } from './lib/ipc'
  import {
    pathsFromDataTransfer,
    recentProjects,
    isExternalFileDrag,
  } from './lib/open'
  import { clampPanelWidth } from './lib/panel-width'
  import {
    applyReadingScroll,
    closeActiveTarget,
    closeWorkspaceTab,
    followOpenRename,
    nextAfterClose,
    openWorkspaceTab,
    persistLeavingTab,
    placeDocTab,
    readingScrollTop,
    scrollBeforeLink,
    sameTab,
    tabKey,
    tabHasUnsavedDraft,
    tabsToReopen,
    promptAfterRename,
    removeTab,
    retitleTab,
    tabTitle,
    unsavedPaths,
    type DocTab,
    type TabPath,
    type TabOpenMode,
    type WorkspacePage,
    type WorkspaceTab,
  } from './lib/tabs'
  import { recordMessage, TOAST_MS, type AppMessage } from './lib/messages'
  import { exportDocumentPdf } from './lib/print'
  import { windowTitle } from './lib/text'
  import {
    DIAGRAM_FRAME_DEFAULT_HEIGHT,
    DIAGRAM_FRAME_DEFAULT_WIDTH,
    nextPreviewZoom,
  } from './lib/zoom'
  import { classifyPreviewHref, linkOpensEditor } from './lib/preview-nav'
  import {
    dirsToReload,
    dropDirAtPoint,
    followRenamedPath,
    isDraftDirty,
    isConfigPath,
    isPdfPath,
    isPreviewOnlyPath,
    isMarkdownPath,
    peekTreeDrag,
    peekTreeDragCopy,
    projectIdAtPoint,
    claimTreeDrop,
    acceptTreeDrop,
    logicalDragPoint,
    treeDropSiteAt,
    targetDir,
    watchTouchesOpenFile,
  } from './lib/tree'
  import EncryptionDialog, {
    type EncryptionAction,
  } from './panes/EncryptionDialog.svelte'
  import SaveChangesDialog from './panes/SaveChangesDialog.svelte'
  import About from './panes/About.svelte'
  import Assistant from './panes/Assistant.svelte'
  import ChromeToolbar from './panes/ChromeToolbar.svelte'
  import Conflict from './panes/Conflict.svelte'
  import Dashboard from './panes/Dashboard.svelte'
  import DocTabs from './panes/DocTabs.svelte'
  import Editor from './panes/Editor.svelte'
  import FindBar from './panes/FindBar.svelte'
  import MessageToasts from './panes/MessageToasts.svelte'
  import Preview from './panes/Preview.svelte'
  import Projects from './panes/Projects.svelte'
  import ContentSearch from './panes/ContentSearch.svelte'
  import QuickOpen from './panes/QuickOpen.svelte'
  import QuickSwitch from './panes/QuickSwitch.svelte'
  import ReloadDisk from './panes/ReloadDisk.svelte'
  import Settings from './panes/Settings.svelte'
  import Tree from './panes/Tree.svelte'

  let projects = $state<Project[]>([])
  let active = $state<Project | null>(null)
  let selectedNode = $state<TreeNode | null>(null)
  let selectedRelPaths = $state<string[]>([])
  let selectedNodes = $state<TreeNode[]>([])
  let finderDropRel = $state<string | null>(null)
  let projectDropId = $state<string | null>(null)
  let docMissing = $state(false)
  let projectsHidden = $state(false)
  let revealRelPath = $state<string | null>(null)
  let html = $state('')
  let docMeta = $state<DocumentMeta | null>(null)
  let openMeta = $state<TabPath | null>(null)
  let error = $state('')
  let errorSeq = $state(0)
  let messageHistory = $state<AppMessage[]>([])
  let sessionReady = false
  let lastSessionBody = ''
  let sessionWrite = Promise.resolve()
  let historyOpen = $state(false)
  let dragging = $state(false)
  let sidebarWidth = $state(220)
  let treeWidth = $state(260)
  let tocWidth = $state(224)
  let editorWidth = $state(480)
  let diagramWidth = $state(DIAGRAM_FRAME_DEFAULT_WIDTH)
  let diagramHeight = $state(DIAGRAM_FRAME_DEFAULT_HEIGHT)
  let diagramZoom = $state(1)
  let diagramLeft = $state<number | null>(null)
  let diagramTop = $state<number | null>(null)
  let diagramChromeTimer: ReturnType<typeof setTimeout> | undefined
  let workspaceEl = $state<HTMLDivElement | undefined>()
  let treeHidden = $state(false)
  let viewMode = $state<ViewMode>('preview')
  let editorOpened = $state(false)
  let draftText = $state('')
  let docSourceMeta = $state<DocumentSource | null>(null)
  let checkboxBusy = false
  let editorApi = $state<MarkdownEditor | null>(null)
  let tabs = $state<DocTab[]>([])
  let switchOpen = $state(false)
  let themeInfos = $state<ThemeInfo[]>([])
  let forcedThemeId = $state<string | null>(null)
  let activeThemeId = $state('paper-light')
  let treeReload = $state(0)
  let watchSeq = $state(0)
  let watchStarting = Promise.resolve()
  let watchDirs = $state<string[]>([])
  let destMode = $state<'copy' | 'move' | null>(null)
  let transferFrom = $state<string[]>([])
  let conflictNames = $state<string[]>([])
  let pendingTransfer = $state<{
    mode: 'copy' | 'move'
    from: string[]
    toDir: string
    fromProjectId?: string
    toProjectId?: string
  } | null>(null)
  let externalPrompt = $state<{
    relPath: string
    name: string
    dirty: boolean
    missing: boolean
    diskHash: string | null
  } | null>(null)
  let ignoredExternal = $state<{ relPath: string; hash: string } | null>(null)
  let settingsOpen = $state(false)
  let settingsFocusAgents = $state(false)
  let aboutOpen = $state(false)
  let libraryPane: { requestClose: () => boolean } | undefined = $state()
  let workspacePage = $state<WorkspacePage>('document')
  let workspaceTabs = $state<WorkspaceTab[]>([])
  let dashboardSnapshot = $state<DashboardSnapshot | null>(null)
  let dashboardError = $state('')
  let assistantBusy = $state(false)
  let assistantError = $state('')
  let assistantTranscript = $state('')
  let assistantModels = $state<AgentChoice[]>([])
  let assistantModelId = $state('')
  let assistantComposer = $state('')
  let assistantHistory = $state<PromptHistoryEntry[]>([])
  let assistantPermission = $state<AgentPermission>('allowance')
  let assistantServerId = $state('')
  let assistantPermit = $state<{
    id: number
    title: string
    options: AgentChoice[]
  } | null>(null)
  let aboutAutocheck = $state(false)
  let aboutCheckSeq = $state(0)
  let projectsReload = $state(0)
  let appVersion = $state('0.1.0')
  let findOpen = $state(false)
  let quickOpen = $state(false)
  let contentSearchOpen = $state(false)
  let contentScope = $state('')
  let articleEl = $state<HTMLElement | undefined>()
  let appConfig = $state<Config | null>(null)
  let expandedSeed = $state<string[]>([])
  let confirmDelete = $state(true)
  let showToc = $state(true)
  let trashConfirm = $state<TreeNode | null>(null)
  let fontSize = $state(16)
  let previewZoom = $state(1)
  let lineHeight = $state(1.65)
  let measureCh = $state(72)
  let bodyFont = $state('New York')
  let monoFont = $state('JetBrains Mono')
  let resizeStart = $state<{
    kind: 'sidebar' | 'tree' | 'toc' | 'editor'
    x: number
    width: number
  } | null>(null)

  let encryptionAction = $state<EncryptionAction | null>(null)
  let encryptionPath = $state('')
  let convertedOriginal = $state<{
    projectId: string
    source: string
    encrypted: string
  } | null>(null)
  let secureOperations = $state(0)
  let closingDocuments = $state(false)
  let documentGeneration = 0
  let projectGeneration = 0
  const pendingSaves = new SvelteMap<string, Promise<void>>()
  let closePrompt = $state<{
    path: string
    protectedNote: boolean
    resolve: (choice: 'save' | 'discard' | 'cancel') => void
  } | null>(null)

  function showEncryption(action: EncryptionAction) {
    if (!active || secureOperations || closePrompt) return
    encryptionPath =
      action === 'create'
        ? 'Untitled.md.age'
        : action === 'encrypt'
          ? `${openMeta?.relPath ?? 'Untitled.md'}.age`
          : action === 'export'
            ? (openMeta?.relPath ?? 'note.md.age').replace(/\.age$/i, '')
            : (openMeta?.relPath ?? '')
    encryptionAction = action
  }

  function closeEncryption() {
    encryptionAction = null
    convertedOriginal = null
  }

  async function submitEncryption(destination: string, password: string) {
    if (!active) return
    const projectId = active.id
    const relPath = openMeta?.relPath
    const action = encryptionAction
    secureOperations += 1
    try {
      if (action === 'original' && convertedOriginal) {
        const original = convertedOriginal
        await docDeleteOriginal(original.projectId, original.encrypted)
        tabs = removeTab(tabs, {
          projectId: original.projectId,
          relPath: original.source,
        })
        treeReload += 1
        closeEncryption()
      } else if (action === 'create' || action === 'encrypt') {
        if (action === 'encrypt' && relPath && !docSourceMeta)
          await loadSource(relPath)
        // The source file remains intact. Encrypt the current buffer, including unsaved edits.
        if (action === 'encrypt') {
          if (!relPath || !docSourceMeta || !docMeta)
            throw new Error(
              'The original note could not be loaded. Try opening it again.',
            )
          await docEncryptExisting(
            projectId,
            relPath,
            destination,
            draftText,
            docMeta.hash,
            {
              eol: docSourceMeta.eol,
              bom: docSourceMeta.bom,
              trailingNewline: docSourceMeta.trailingNewline,
            },
            password,
          )
        } else await docCreateEncrypted(projectId, destination, '', password)
        treeReload += 1
        encryptionAction = null
        await openDocument(
          destination,
          false,
          'pin',
          action === 'encrypt' ? 'preview' : 'editor',
          undefined,
          undefined,
          true,
        )
        if (action === 'encrypt' && relPath) {
          convertedOriginal = {
            projectId,
            source: relPath,
            encrypted: destination,
          }
          encryptionPath = relPath
          encryptionAction = 'original'
        }
      } else if (relPath && action === 'unlock') {
        await docUnlock(projectId, relPath, password)
        encryptionAction = null
        await openDocument(
          relPath,
          true,
          'pin',
          'preview',
          undefined,
          undefined,
          true,
        )
      } else if (relPath && (action === 'password' || action === 'export')) {
        if (!docSourceMeta) await loadSource(relPath)
        if (docSourceMeta && draftText !== docSourceMeta.text)
          await saveDocument()
        if (!docMeta) return
        if (action === 'password') {
          const written = await docChangePassword(
            projectId,
            relPath,
            docMeta.hash,
            password,
          )
          docMeta = { ...docMeta, hash: written.hash, size: written.size }
        } else {
          await docExportDecrypted(
            projectId,
            relPath,
            destination,
            docMeta.hash,
          )
          treeReload += 1
        }
        encryptionAction = null
      }
    } finally {
      secureOperations -= 1
    }
  }

  function findOpenTab(target: TabPath): DocTab | null {
    return sameTab(openMeta, target)
      ? snapshotCurrentTab()
      : (tabs.find((tab) => sameTab(tab, target)) ?? null)
  }

  async function confirmClose(target: TabPath): Promise<boolean> {
    await pendingSaves.get(tabKey(target))
    const current = findOpenTab(target)
    if (!current?.docSourceMeta || !tabHasUnsavedDraft(current)) return true
    const protectedNote = current.docMeta?.security === 'unlocked'
    const choice = await new Promise<'save' | 'discard' | 'cancel'>(
      (resolve) => {
        closePrompt = { path: current.relPath, protectedNote, resolve }
      },
    )
    closePrompt = null
    if (choice === 'cancel') return false
    if (choice === 'discard' && protectedNote) {
      await docSnapshotEncrypted(
        current.projectId,
        current.relPath,
        current.draftText,
        {
          eol: current.docSourceMeta.eol,
          bom: current.docSourceMeta.bom,
          trailingNewline: current.docSourceMeta.trailingNewline,
        },
      )
      return true
    }
    await saveTab(current)
    return confirmClose(target)
  }

  async function lockNote() {
    if (!active || !openMeta || secureOperations || closingDocuments) return
    closingDocuments = true
    try {
      encryptionAction = null
      const target = openMeta
      const { relPath } = target
      if (!(await confirmClose(target))) return
      secureOperations += 1
      try {
        await docLock(active.id, relPath)
        documentGeneration += 1
        draftPreviewGen += 1
        html = ''
        draftText = ''
        docSourceMeta = null
        editorApi = null
        editorOpened = false
        findOpen = false
        tabs = removeTab(tabs, target)
        await openDocument(
          relPath,
          true,
          'pin',
          'preview',
          undefined,
          undefined,
          true,
        )
      } finally {
        secureOperations -= 1
      }
    } finally {
      closingDocuments = false
    }
  }

  async function clearEncryptedTabs(closingWindow = false): Promise<boolean> {
    if (closingDocuments) return false
    closingDocuments = true
    try {
      const current = snapshotCurrentTab()
      const all = current ? placeDocTab(tabs, current, 'keep') : tabs
      const unlocked = all.filter((tab) => tab.docMeta?.security === 'unlocked')
      for (const tab of closingWindow ? all : unlocked) {
        if (!(await confirmClose(tab))) return false
      }
      if (unlocked.length === 0) return true
      await docLockAll()
      documentGeneration += 1
      draftPreviewGen += 1
      tabs = tabs.map((tab) =>
        tab.docMeta?.security === 'unlocked'
          ? {
              ...tab,
              html: '',
              draftText: '',
              editorPosition: undefined,
              docSourceMeta: null,
              viewMode: 'preview',
              docMeta: {
                ...tab.docMeta,
                security: 'locked',
                toc: [],
                writable: false,
                sourceOnly: true,
                chunkCount: 0,
              },
            }
          : tab,
      )
      if (docMeta?.security === 'unlocked') {
        html = ''
        draftText = ''
        docSourceMeta = null
        editorApi = null
        editorOpened = false
        docMeta = {
          ...docMeta,
          security: 'locked',
          toc: [],
          writable: false,
          sourceOnly: true,
          chunkCount: 0,
        }
        viewMode = 'preview'
        findOpen = false
      }
      return true
    } finally {
      closingDocuments = false
    }
  }

  function noteQuietly(message: string) {
    messageHistory = recordMessage(messageHistory, message)
  }

  function currentSession(): OpenSession {
    return openSession({
      projectId: active?.id ?? '',
      tabs,
      activeRelPath: openMeta?.relPath ?? null,
      workspaceTabs,
      page: workspacePage,
      viewMode,
    })
  }

  function writeSession(snapshot: OpenSession) {
    const body = JSON.stringify(snapshot)
    if (!snapshot.project_id || body === lastSessionBody) {
      return
    }
    lastSessionBody = body
    sessionWrite = sessionWrite
      .then(() => sessionSet(snapshot))
      .catch((cause) => {
        if (lastSessionBody === body) {
          lastSessionBody = ''
        }
        showError(errorMessage(cause))
      })
  }

  $effect(() => {
    const snapshot = currentSession()
    if (!sessionReady) {
      return
    }
    writeSession(snapshot)
  })

  function sameToc(
    left: DocumentMeta['toc'],
    right: DocumentMeta['toc'],
  ): boolean {
    if (left.length !== right.length) {
      return false
    }
    for (let index = 0; index < left.length; index += 1) {
      const before = left[index]
      const after = right[index]
      if (
        !before ||
        !after ||
        before.level !== after.level ||
        before.title !== after.title ||
        before.id !== after.id
      ) {
        return false
      }
    }
    return true
  }

  let draftPreviewGen = 0
  let previewSourcePosition = $state<{ line: number; lines: number } | null>(
    null,
  )
  $effect(() => {
    previewSourcePosition = null
    if (viewMode === 'editor' || !active || !openMeta || !docSourceMeta) {
      return
    }
    if (!isMarkdownPath(openMeta.relPath)) {
      return
    }
    const text = draftText
    const projectId = active.id
    const relPath = openMeta.relPath
    const generation = ++draftPreviewGen
    const handle = setTimeout(() => {
      void docPreview(projectId, relPath, text)
        .then((preview) => {
          if (
            generation !== draftPreviewGen ||
            active?.id !== projectId ||
            openMeta?.relPath !== relPath ||
            draftText !== text ||
            viewMode === 'editor'
          ) {
            return
          }
          html = preview.html
          previewSourcePosition =
            viewMode === 'split' && (appConfig?.editor.sync_scroll ?? true)
              ? (editorApi?.activeSourceLine() ?? null)
              : null
          if (
            docMeta &&
            openMeta?.relPath === relPath &&
            !sameToc(docMeta.toc, preview.toc)
          ) {
            docMeta = { ...docMeta, toc: preview.toc }
          }
        })
        .catch((cause) => {
          if (generation === draftPreviewGen) {
            showError(errorMessage(cause))
          }
        })
    }, 120)
    return () => {
      clearTimeout(handle)
      draftPreviewGen += 1
    }
  })

  function showError(message: string) {
    const text = message.trim()
    if (!text) {
      error = ''
      return
    }
    messageHistory = recordMessage(messageHistory, text)
    error = text
    errorSeq += 1
  }

  $effect(() => {
    const seq = errorSeq
    if (!error) {
      return
    }
    const handle = setTimeout(() => {
      if (errorSeq === seq) {
        error = ''
      }
    }, TOAST_MS)
    return () => clearTimeout(handle)
  })

  const documentTitle = $derived(
    workspacePage === 'assistant'
      ? 'Assistant'
      : workspacePage === 'dashboard'
        ? 'Dashboard'
        : workspacePage === 'graph'
          ? 'Graph'
          : workspacePage === 'library'
            ? 'Library'
            : workspacePage === 'tags'
              ? 'Tags Cloud'
              : windowTitle(active?.path, openMeta?.relPath),
  )

  $effect(() => {
    const title = documentTitle
    void setWindowTitle(title).catch((cause) => {
      showError(errorMessage(cause))
    })
  })

  const dirtyRelPaths = $derived(
    unsavedPaths(
      tabs.filter((tab) => tab.projectId === active?.id),
      openMeta?.relPath ?? null,
      isDraftDirty(editorOpened, docSourceMeta, draftText),
    ),
  )

  const emptyMessage = $derived(
    destMode
      ? 'Choose a destination folder in the tree.'
      : docMissing
        ? 'This file is no longer in the project.'
        : docMeta?.sourceOnly
          ? (docMeta.readonlyReason ??
            'This file cannot be previewed as Markdown.')
          : openMeta
            ? 'This note is empty.'
            : active
              ? 'Select a file in the tree, or drop a file onto the window.'
              : 'Your Markdown projects will appear here. Drop files or folders to open them.',
  )

  function applyConfig(config: Config) {
    forcedThemeId = null
    appConfig = config
    sidebarWidth = config.window.sidebar_w
    treeWidth = config.window.tree_w
    tocWidth = config.window.toc_w
    editorWidth = config.window.editor_w
    diagramWidth = config.window.diagram_w
    diagramHeight = config.window.diagram_h
    diagramZoom = config.window.diagram_zoom
    diagramLeft = config.window.diagram_x
    diagramTop = config.window.diagram_y
    fontSize = config.typography.font_size
    lineHeight = config.typography.line_height
    measureCh = config.typography.measure_ch
    bodyFont = config.typography.body_font
    monoFont = config.typography.mono_font
    confirmDelete = config.files.confirm_delete
    showToc = config.viewer.show_toc
    assistantPermission = config.agents?.permission ?? 'allowance'
    const servers = config.agents?.servers ?? []
    if (
      !assistantServerId ||
      !servers.some((server) => server.id === assistantServerId)
    ) {
      assistantServerId =
        config.agents?.default_server_id ?? servers[0]?.id ?? ''
    }
    applyTheme(config)
  }

  function applyTheme(config: Config) {
    if (typeof document === 'undefined') {
      return
    }
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const id =
      forcedThemeId ??
      (config.appearance.follow_system
        ? systemDark
          ? config.appearance.theme_dark
          : config.appearance.theme
        : config.appearance.theme)
    document.documentElement.dataset.theme = id
    activeThemeId = id
  }

  function menuActionId(payload: unknown): string {
    if (typeof payload === 'string') {
      return payload
    }
    if (payload && typeof payload === 'object' && 'id' in payload) {
      const id = (payload as { id: unknown }).id
      if (typeof id === 'string') {
        return id
      }
    }
    return ''
  }

  async function checkUpdatesOnLaunch() {
    try {
      const check = await updatesCheck()
      if (!check.available) {
        return
      }
      aboutAutocheck = true
      aboutCheckSeq += 1
      aboutOpen = true
    } catch (cause) {
      showError(errorMessage(cause))
    }
  }

  async function openSettings(opts?: { agents?: boolean }) {
    settingsFocusAgents = opts?.agents ?? false
    settingsOpen = true
    if (appConfig) {
      return
    }
    try {
      applyConfig(await configGet())
    } catch (cause) {
      showError(errorMessage(cause))
    }
  }

  async function openAssistant() {
    workspaceTabs = openWorkspaceTab(workspaceTabs, 'assistant')
    workspacePage = 'assistant'
    assistantError = ''
    try {
      assistantHistory = await agentPromptHistory()
      if (appConfig) {
        applyConfig(appConfig)
      }
    } catch (cause) {
      assistantError = errorMessage(cause)
    }
  }

  function openTags() {
    workspaceTabs = openWorkspaceTab(workspaceTabs, 'tags')
    workspacePage = 'tags'
  }

  function openLibrary() {
    workspaceTabs = openWorkspaceTab(workspaceTabs, 'library')
    workspacePage = 'library'
  }

  async function openWorkspaceNote(projectId: string, path: string) {
    await selectDocTab({ projectId, relPath: path }, 'pin')
  }

  async function useLibraryContext(text: string) {
    if (secureOperations || closePrompt)
      throw new Error('Finish the current document operation first.')
    assistantComposer = assistantComposer
      ? `${assistantComposer}\n\n${text}`
      : text
    await openAssistant()
  }

  function openGraph() {
    workspaceTabs = openWorkspaceTab(workspaceTabs, 'graph')
    workspacePage = 'graph'
  }

  async function openDashboard() {
    workspaceTabs = openWorkspaceTab(workspaceTabs, 'dashboard')
    workspacePage = 'dashboard'
    dashboardError = ''
    try {
      dashboardSnapshot = await dashboardGet(active?.id ?? null)
    } catch (cause) {
      dashboardError = errorMessage(cause)
    }
  }

  function applyAgentEvent(event: AgentClientEvent) {
    switch (event.kind) {
      case 'ready':
        assistantModels = event.models
        assistantModelId = event.models[0]?.id ?? ''
        assistantBusy = false
        break
      case 'message':
        assistantTranscript += event.text
        break
      case 'tool':
        assistantTranscript += `\n[${event.title}: ${event.status}]`
        break
      case 'permission':
        assistantPermit = {
          id: event.id,
          title: event.title,
          options: event.options,
        }
        break
      case 'done':
        assistantBusy = false
        assistantTranscript += assistantTranscript.endsWith('\n') ? '' : '\n'
        break
      case 'error':
        assistantBusy = false
        assistantError = event.message
        break
    }
    if (event.kind !== 'message' && workspacePage === 'dashboard') {
      void openDashboard()
    }
  }

  async function startAssistantChat(): Promise<boolean> {
    if (!active) {
      assistantError = 'Open a folder first.'
      return false
    }
    if (!assistantServerId) {
      assistantError = 'Add an agent in Settings.'
      return false
    }
    assistantError = ''
    assistantTranscript = ''
    assistantPermit = null
    assistantBusy = true
    try {
      const ready = await agentStart(
        assistantServerId,
        active.id,
        assistantPermission,
      )
      applyAgentEvent(ready)
      return true
    } catch (cause) {
      assistantBusy = false
      assistantError = errorMessage(cause)
      return false
    }
  }

  async function sendAssistantPrompt(text: string) {
    assistantComposer = ''
    assistantTranscript +=
      (assistantTranscript ? '\n\n' : '') + `You: ${text}\n\n`
    assistantBusy = true
    assistantError = ''
    try {
      await agentPrompt(assistantServerId, text)
      assistantHistory = await agentPromptHistory()
    } catch (cause) {
      assistantBusy = false
      assistantError = errorMessage(cause)
    }
  }

  async function adjustReadingFont(delta: number) {
    const config = await configGet()
    if (config.viewer.preview_font_size !== 0) {
      config.viewer.preview_font_size = Math.min(
        32,
        Math.max(10, config.viewer.preview_font_size + delta),
      )
    } else {
      config.typography.font_size = Math.min(
        32,
        Math.max(10, config.typography.font_size + delta),
      )
    }
    await configSet(config)
    applyConfig(config)
  }

  async function toggleToc() {
    const next = !showToc
    showToc = next
    if (appConfig) {
      appConfig.viewer.show_toc = next
    }
    try {
      const config = await configGet()
      config.viewer.show_toc = next
      await configSet(config)
    } catch (cause) {
      showToc = !next
      if (appConfig) {
        appConfig.viewer.show_toc = !next
      }
      throw cause
    }
  }

  async function persistPanelWidth(
    kind: 'sidebar' | 'tree' | 'toc' | 'editor',
    width: number,
  ) {
    const config = await configGet()
    const pixels = Math.round(width)
    if (kind === 'sidebar') {
      config.window.sidebar_w = pixels
    } else if (kind === 'tree') {
      config.window.tree_w = pixels
    } else if (kind === 'toc') {
      config.window.toc_w = pixels
    } else {
      config.window.editor_w = pixels
    }
    await configSet(config)
  }

  async function persistDiagramChrome(next: {
    width: number
    height: number
    zoom: number
    left: number
    top: number
  }) {
    const width = Math.round(next.width)
    const height = Math.round(next.height)
    const left = Math.round(next.left)
    const top = Math.round(next.top)
    const zoom = next.zoom
    diagramWidth = width
    diagramHeight = height
    diagramZoom = zoom
    diagramLeft = left
    diagramTop = top
    if (appConfig) {
      appConfig.window.diagram_w = width
      appConfig.window.diagram_h = height
      appConfig.window.diagram_zoom = zoom
      appConfig.window.diagram_x = left
      appConfig.window.diagram_y = top
    }
    const config = await configGet()
    config.window.diagram_w = width
    config.window.diagram_h = height
    config.window.diagram_zoom = zoom
    config.window.diagram_x = left
    config.window.diagram_y = top
    await configSet(config)
  }

  function rememberDiagramChrome(
    next: {
      width: number
      height: number
      zoom: number
      left: number
      top: number
    },
    immediate: boolean,
  ) {
    diagramWidth = Math.round(next.width)
    diagramHeight = Math.round(next.height)
    diagramZoom = next.zoom
    diagramLeft = Math.round(next.left)
    diagramTop = Math.round(next.top)
    if (diagramChromeTimer !== undefined) {
      clearTimeout(diagramChromeTimer)
      diagramChromeTimer = undefined
    }
    if (immediate) {
      void persistDiagramChrome(next).catch((cause) => {
        showError(errorMessage(cause))
      })
      return
    }
    diagramChromeTimer = setTimeout(() => {
      diagramChromeTimer = undefined
      void persistDiagramChrome({
        width: diagramWidth,
        height: diagramHeight,
        zoom: diagramZoom,
        left: diagramLeft ?? 0,
        top: diagramTop ?? 0,
      }).catch((cause) => {
        showError(errorMessage(cause))
      })
    }, 300)
  }

  function applyPanelDrag(
    kind: 'sidebar' | 'tree' | 'toc' | 'editor',
    requested: number,
  ) {
    const next = clampPanelWidth(
      kind,
      requested,
      workspaceEl?.clientWidth || 1600,
    )
    if (kind === 'sidebar') {
      sidebarWidth = next
    } else if (kind === 'tree') {
      treeWidth = next
    } else if (kind === 'toc') {
      tocWidth = next
    } else {
      editorWidth = next
    }
    return next
  }

  async function activateProject(
    project: Project,
    openRelPath?: string | null,
    options?: { skipFile?: boolean; mode?: TabOpenMode; viewMode?: ViewMode },
  ) {
    if (secureOperations || closingDocuments) return
    const generation = ++projectGeneration
    const switching = active?.id !== project.id || active.path !== project.path
    if (switching || options?.skipFile) {
      const expanded = await treeExpandedGet(project.id)
      if (
        generation !== projectGeneration ||
        secureOperations ||
        closingDocuments
      )
        return
      if (switching && active && !(await clearEncryptedTabs())) return
      if (generation !== projectGeneration) return
      const leaving = snapshotCurrentTab()
      if (leaving) tabs = placeDocTab(tabs, leaving, 'pin')
      if (active)
        tabs = tabs.map((tab) =>
          tab.projectId === active?.id && tab.preview
            ? { ...tab, preview: false }
            : tab,
        )
      clearCurrentDocument()
      active = project
      expandedSeed = expanded
      watchDirs = []
      watchStarting = watchStarting
        .then(async () => {
          if (active?.id === project.id) await watchStart(project.id)
        })
        .catch((cause) => showError(errorMessage(cause)))
    }
    const focus = options?.skipFile ? null : (openRelPath ?? project.last_file)
    if (focus) {
      revealRelPath = focus
      await openDocument(focus, false, options?.mode, options?.viewMode)
    }
  }

  async function selectDocTab(tab: TabPath, mode: TabOpenMode = 'keep') {
    if (secureOperations || closingDocuments) return
    if (active?.id === tab.projectId) {
      await openDocument(tab.relPath, false, mode)
    } else {
      const project =
        projects.find((item) => item.id === tab.projectId) ??
        (await projectsGet(tab.projectId))
      await activateProject(project, tab.relPath, { mode })
    }
  }

  function clearCurrentDocument(invalidateOpen = true) {
    if (invalidateOpen) documentGeneration += 1
    draftPreviewGen += 1
    html = ''
    docMeta = null
    openMeta = null
    docSourceMeta = null
    draftText = ''
    docMissing = false
    externalPrompt = null
    ignoredExternal = null
    pendingReadingScroll = null
    pendingAnchor = null
    editorApi = null
    findOpen = false
    revealRelPath = null
    setSelection([])
  }

  async function pickOpen(kind: 'file' | 'folder') {
    try {
      const opened = await pickAndOpen(kind)
      if (!opened) {
        return
      }
      await applyOpened(opened.project, opened.openRelPath)
    } catch (cause) {
      showError(errorMessage(cause))
    }
  }

  async function applyOpened(project: Project, openRelPath: string | null) {
    await loadProjects()
    projectsReload += 1
    await activateProject(project, openRelPath)
    error = ''
  }

  async function drainExternalOpens() {
    if (secureOperations || closePrompt) return
    const opened = await takeExternalOpen()
    if (!opened) return
    await applyOpened(opened.project, opened.openRelPath)
  }

  async function handleMenu(id: string) {
    try {
      if (secureOperations || closePrompt) return
      if (id === 'encryption-manage') {
        showEncryption('manage')
        return
      }
      if (id === 'window-close' || id === 'app-quit') {
        closeEncryption()
        if (await clearEncryptedTabs(true))
          await finishWindowClose(id === 'app-quit')
        return
      }
      if (encryptionAction || closingDocuments) return
      if (id === 'file-open-file') {
        await pickOpen('file')
        return
      }
      if (id === 'file-open-folder') {
        await pickOpen('folder')
        return
      }
      if (id === 'file-new') {
        await createUntitled('file')
        return
      }
      if (id === 'file-new-folder') {
        await createUntitled('folder')
        return
      }
      if (id === 'file-trash') {
        requestTrash()
        return
      }
      if (id === 'file-close-tab') {
        closeActiveTab()
        return
      }
      if (id === 'go-reveal') {
        await revealSelected()
        return
      }
      if (id === 'go-external-editor') {
        await openSelectedExternal()
        return
      }
      if (id === 'view-toggle-tree') {
        treeHidden = !treeHidden
        return
      }
      if (id === 'view-toggle-projects') {
        projectsHidden = !projectsHidden
        return
      }
      if (id === 'go-switch-project') {
        switchOpen = true
        return
      }
      if (id === 'go-open-file') {
        if (!active) {
          showError('Open a folder first.')
          return
        }
        quickOpen = true
        return
      }
      if (id === 'go-search-files') {
        if (!active) {
          showError('Open a folder first.')
          return
        }
        contentScope = ''
        contentSearchOpen = true
        return
      }
      if (id === 'edit-find') {
        if (!html) {
          showError('Open a document first.')
          return
        }
        if (viewMode === 'editor') {
          await setViewMode('split')
        }
        findOpen = true
        return
      }
      if (id === 'edit-find-replace') {
        showError('Find and replace arrives with the editor.')
        return
      }
      if (id === 'file-save') {
        await saveDocument()
        return
      }
      if (id === 'edit-format') {
        await formatDocument()
        return
      }
      if (id === 'file-export') {
        if (docMeta?.security === 'unlocked') {
          showError(
            'Use Protect → Export decrypted .md to create an unencrypted copy.',
          )
          return
        }
        if (!openMeta) {
          showError('Open a document first.')
          return
        }
        const articleHtml = articleEl?.innerHTML || html
        if (!articleHtml.trim()) {
          showError('There is nothing to export yet.')
          return
        }
        const themeCss =
          document.getElementById('theme-tokens')?.textContent ?? ''
        try {
          await exportDocumentPdf({
            relPath: openMeta.relPath,
            articleHtml,
            themeId: activeThemeId,
            themeCss,
            fontSize,
            lineHeight,
            measureCh,
            bodyFont,
            monoFont,
          })
        } catch (cause) {
          showError(errorMessage(cause))
        }
        return
      }
      if (id === 'view-toggle-editor') {
        await setViewMode(viewMode === 'editor' ? 'preview' : 'editor')
        return
      }
      if (id === 'view-toggle-split') {
        await setViewMode(viewMode === 'split' ? 'preview' : 'split')
        return
      }
      if (
        id === 'edit-bold' ||
        id === 'edit-italic' ||
        id === 'edit-link' ||
        id === 'edit-image' ||
        id === 'edit-inline-code' ||
        id === 'edit-list' ||
        id === 'edit-quote' ||
        id.startsWith('edit-heading-')
      ) {
        await applyEditorCommand(id)
        return
      }
      if (id === 'app-settings' || id === 'file-settings') {
        await openSettings()
        return
      }
      if (id === 'view-assistant') {
        await openAssistant()
        return
      }
      if (id === 'view-dashboard') {
        await openDashboard()
        return
      }
      if (id === 'view-tags') {
        openTags()
        return
      }
      if (id === 'view-library') {
        openLibrary()
        return
      }
      if (id === 'view-graph') {
        openGraph()
        return
      }
      if (id === 'app-about' || id === 'file-about') {
        aboutAutocheck = false
        aboutOpen = true
        return
      }
      if (id === 'app-check-updates' || id === 'file-check-updates') {
        aboutAutocheck = true
        aboutCheckSeq += 1
        aboutOpen = true
        return
      }
      if (id === 'view-toggle-theme' && appConfig) {
        const light = appConfig.appearance.theme
        const dark = appConfig.appearance.theme_dark
        const current = document.documentElement.dataset.theme
        forcedThemeId = current === dark ? light : dark
        applyTheme(appConfig)
        return
      }
      if (
        id === 'view-font-larger' ||
        id === 'view-font-smaller' ||
        id === 'view-font-reset'
      ) {
        applyConfig(await configGet())
        return
      }
      if (id === 'reading-font-larger') {
        await adjustReadingFont(1)
        return
      }
      if (id === 'reading-font-smaller') {
        await adjustReadingFont(-1)
        return
      }
      if (id === 'view-zoom-in') {
        previewZoom = nextPreviewZoom(previewZoom, 0.1)
        return
      }
      if (id === 'view-zoom-out') {
        previewZoom = nextPreviewZoom(previewZoom, -0.1)
        return
      }
      if (id === 'view-zoom-reset') {
        previewZoom = 1
        return
      }
    } catch (cause) {
      showError(errorMessage(cause))
    }
  }

  function fileNode(relPath: string): TreeNode {
    const name = relPath.split('/').filter(Boolean).at(-1) ?? relPath
    return { name, relPath, kind: 'file' }
  }

  async function createUntitled(kind: UntitledKind) {
    if (!active) {
      showError('Open a folder first.')
      return
    }
    const created = await fsCreateUntitled(
      active.id,
      targetDir(selectedNode),
      kind,
    )
    setSelection([created])
    revealRelPath = created.relPath
    treeReload += 1
    if (kind === 'file') {
      await openDocument(created.relPath)
    }
  }

  function setSelection(nodes: TreeNode[]) {
    selectedNodes = nodes
    selectedRelPaths = nodes.map((node) => node.relPath)
    selectedNode = nodes.at(-1) ?? null
  }

  function requestTrash() {
    if (!active || selectedNodes.length === 0) {
      showError('Select a file or folder first.')
      return
    }
    if (confirmDelete) {
      trashConfirm = selectedNode
      return
    }
    void trashNodes(selectedNodes)
  }

  async function trashNodes(nodes: TreeNode[]) {
    if (!active || nodes.length === 0) return
    const projectId = active.id
    const paths = nodes.map((node) => node.relPath)
    try {
      await fsTrash(projectId, paths)
      trashConfirm = null
      treeReload += 1
      if (
        active?.id === projectId &&
        paths.some((path) => selectedRelPaths.includes(path))
      ) {
        setSelection([])
      }
      await applyTrashed(projectId, paths)
    } catch (cause) {
      showError(errorMessage(cause))
    }
  }

  async function applyTrashed(projectId: string, paths: string[]) {
    for (const tab of tabs) {
      if (
        tab.projectId !== projectId ||
        !paths.some(
          (path) => tab.relPath === path || tab.relPath.startsWith(`${path}/`),
        )
      )
        continue
      const current = findOpenTab(tab)
      if (current && tabHasUnsavedDraft(current)) {
        showError(
          `“${tab.title}” was moved to Trash. Its unsaved edits are still open.`,
        )
      } else await closeTab(tab)
    }
  }

  function allowProjectChange(projectId: string): boolean {
    if (closingDocuments || secureOperations) return false
    if (
      tabs.some((tab) => {
        if (tab.projectId !== projectId) return false
        const current = findOpenTab(tab)
        return (
          pendingSaves.has(tabKey(tab)) ||
          Boolean(current && tabHasUnsavedDraft(current))
        )
      })
    ) {
      showError('Save the project’s open files first.')
      return false
    }
    return true
  }

  async function revealSelected() {
    if (!active) {
      showError('Open a folder first.')
      return
    }
    await revealInFinder(active.id, selectedNode?.relPath ?? '')
  }

  async function openSelectedExternal() {
    if (!active || !selectedNode || selectedNode.kind === 'directory') {
      showError('Select a file first.')
      return
    }
    await openExternal(active.id, selectedNode.relPath)
  }

  async function transfer(
    mode: 'copy' | 'move',
    from: string[],
    toDir: string,
  ) {
    if (!active || (from.length === 0 && transferFrom.length === 0)) {
      return
    }
    const sources = from.length > 0 ? from : transferFrom
    if (toDir === '' && destMode === null) {
      destMode = mode
      transferFrom = sources
      showError('Choose a destination folder.')
      return
    }
    destMode = null
    const destProjectId = active.id
    const sourceProjectId = active.id
    const conflicts = await copyConflicts(destProjectId, sources, toDir)
    if (conflicts.length > 0) {
      pendingTransfer = {
        mode,
        from: sources,
        toDir,
        fromProjectId: sourceProjectId,
        toProjectId: destProjectId,
      }
      conflictNames = conflicts
      return
    }
    await finishTransfer(
      mode,
      sources,
      toDir,
      'keepBoth',
      sourceProjectId,
      destProjectId,
    )
  }

  async function finishTransfer(
    mode: 'copy' | 'move',
    from: string[],
    toDir: string,
    conflict: ConflictStrategy,
    fromProjectId?: string,
    toProjectId?: string,
  ) {
    if (!active) {
      return
    }
    const destProjectId =
      toProjectId ?? pendingTransfer?.toProjectId ?? active.id
    const sourceProjectId =
      fromProjectId ?? pendingTransfer?.fromProjectId ?? active.id
    if (sourceProjectId !== destProjectId) {
      await fsTransfer(
        sourceProjectId,
        from,
        destProjectId,
        toDir,
        mode === 'copy',
        conflict,
      )
      if (mode === 'move' && sourceProjectId === active.id) {
        const openPath = openMeta?.relPath
        if (
          openPath &&
          from.some(
            (path) => openPath === path || openPath.startsWith(`${path}/`),
          )
        ) {
          void closeTab({ projectId: sourceProjectId, relPath: openPath })
        }
      }
    } else if (mode === 'copy') {
      await fsCopy(active.id, from, toDir, conflict)
    } else {
      await fsMove(active.id, from, toDir, conflict)
    }
    pendingTransfer = null
    conflictNames = []
    treeReload += 1
  }

  async function transferAcross(
    toProject: Project,
    fromProjectId: string,
    from: string[],
    copy: boolean,
  ) {
    if (from.length === 0) {
      return
    }
    if (!claimTreeDrop(toProject.id, from)) {
      return
    }
    if (fromProjectId === toProject.id) {
      destMode = copy ? 'copy' : 'move'
      await transfer(copy ? 'copy' : 'move', from, '')
      return
    }
    const mode = copy ? 'copy' : 'move'
    const conflicts = await copyConflicts(toProject.id, from, '')
    if (conflicts.length > 0) {
      pendingTransfer = {
        mode,
        from,
        toDir: '',
        fromProjectId,
        toProjectId: toProject.id,
      }
      conflictNames = conflicts
      return
    }
    await finishTransfer(
      mode,
      from,
      '',
      'keepBoth',
      fromProjectId,
      toProject.id,
    )
  }

  async function navigate(href: string, scrollAtClick: number) {
    const action = classifyPreviewHref(href, {
      projectId: active?.id ?? null,
      projectPath: active?.path ?? null,
      currentRelPath: openMeta?.relPath ?? null,
    })
    if (action.kind === 'hash') {
      articleEl
        ?.querySelector(`#${CSS.escape(action.id)}`)
        ?.scrollIntoView({ block: 'start', behavior: 'smooth' })
      return
    }
    if (action.kind === 'http') {
      pinReadingScroll(scrollAtClick)
      const documentAtClick = openMeta
      await openUrl(action.url)
      if (openMeta === documentAtClick) pinReadingScroll(scrollAtClick)
      return
    }
    if (action.kind !== 'document' || !active) {
      return
    }
    revealRelPath = action.relPath
    pinReadingScroll(scrollAtClick)
    await openDocument(
      action.relPath,
      false,
      'pin',
      undefined,
      action.hash,
      scrollAtClick,
    )
    if (
      openMeta?.relPath === action.relPath &&
      linkOpensEditor(action.relPath, docMeta?.sourceOnly ?? false) &&
      viewMode === 'preview'
    ) {
      await setViewMode('editor')
    }
  }

  function applyWatch(event: FsChangedEvent) {
    if (!active || event.projectId !== active.id) {
      return
    }
    if ('rescanExpanded' in event.update) {
      watchDirs = ['', ...event.update.rescanExpanded.paths.map((path) => path)]
    } else {
      watchDirs = dirsToReload(event.update.pathsChanged.paths)
    }
    watchSeq += 1
    if (
      openMeta &&
      event.projectId === openMeta.projectId &&
      watchTouchesOpenFile(event.update, openMeta.relPath)
    ) {
      void checkExternalChange()
    }
  }

  async function checkExternalChange() {
    if (!active || !openMeta || !docMeta || externalPrompt) {
      return
    }
    const projectId = active.id
    const relPath = openMeta.relPath
    const knownHash = docMeta.hash
    try {
      const stat = await docStat(projectId, relPath)
      if (
        !openMeta ||
        openMeta.relPath !== relPath ||
        active?.id !== projectId
      ) {
        return
      }
      if (stat.hash === knownHash) {
        return
      }
      if (
        ignoredExternal?.relPath === relPath &&
        ignoredExternal.hash === stat.hash
      ) {
        return
      }
      externalPrompt = {
        relPath,
        name: tabTitle(relPath),
        dirty: isDraftDirty(editorOpened, docSourceMeta, draftText),
        missing: false,
        diskHash: stat.hash,
      }
    } catch {
      if (!openMeta || openMeta.relPath !== relPath) {
        return
      }
      externalPrompt = {
        relPath,
        name: tabTitle(relPath),
        dirty: isDraftDirty(editorOpened, docSourceMeta, draftText),
        missing: true,
        diskHash: null,
      }
    }
  }

  async function reloadFromDisk() {
    const prompt = externalPrompt
    externalPrompt = null
    if (!prompt || !active) {
      return
    }
    ignoredExternal = null
    if (prompt.missing) {
      await closeTab({ projectId: active.id, relPath: prompt.relPath })
      return
    }
    if (
      docMeta?.security === 'unlocked' &&
      docSourceMeta &&
      draftText !== docSourceMeta.text
    ) {
      // Reload explicitly discards the buffer. Preserve it before replacing it,
      // including when external ciphertext no longer uses the session password.
      closingDocuments = true
      secureOperations += 1
      try {
        await docSnapshotEncrypted(active.id, prompt.relPath, draftText, {
          eol: docSourceMeta.eol,
          bom: docSourceMeta.bom,
          trailingNewline: docSourceMeta.trailingNewline,
        })
      } finally {
        closingDocuments = false
        secureOperations -= 1
      }
    }
    await openDocument(prompt.relPath, true)
  }

  function keepDiskVersion() {
    if (externalPrompt && !externalPrompt.missing && externalPrompt.diskHash) {
      ignoredExternal = {
        relPath: externalPrompt.relPath,
        hash: externalPrompt.diskHash,
      }
    }
    externalPrompt = null
  }

  async function loadProjects() {
    const listed = await projectsList({ query: null, limit: 200, offset: 0 })
    projects = listed.items
    const currentId = active?.id
    const preferred =
      (currentId && projects.find((project) => project.id === currentId)) ||
      recentProjects(projects, 1)[0]
    return preferred ?? null
  }

  async function loadSource(relPath: string) {
    if (!active) {
      return
    }
    const projectId = active.id
    const previous = docSourceMeta
    const generation = documentGeneration
    const text = draftText
    const loaded = await docSource(projectId, relPath)
    if (
      active?.id !== projectId ||
      openMeta?.relPath !== relPath ||
      generation !== documentGeneration ||
      docMeta?.security === 'locked' ||
      docSourceMeta !== previous ||
      draftText !== text
    )
      return
    docSourceMeta = loaded
    draftText = loaded.text
  }

  function viewForDocument(relPath: string, mode: ViewMode): ViewMode {
    return isPreviewOnlyPath(relPath) ? 'preview' : mode
  }

  async function setViewMode(next: ViewMode) {
    if (docMeta?.security === 'locked') {
      showEncryption('unlock')
      return
    }
    if (openMeta && isPreviewOnlyPath(openMeta.relPath) && next !== 'preview') {
      showError(
        isPdfPath(openMeta.relPath)
          ? 'PDFs open in Preview. Editing is not available.'
          : 'Images open in Preview. Editing is not available.',
      )
      return
    }
    if (next !== viewMode) persistCurrentTab()
    viewMode = next
    if (next !== 'preview') {
      editorOpened = true
    }
    if (openMeta) {
      tabs = tabs.map((tab) =>
        sameTab(openMeta, tab) ? { ...tab, viewMode: next } : tab,
      )
    }
    if (next !== 'editor' && openMeta && !articleEl) {
      const saved = tabs.find((tab) => sameTab(openMeta, tab))
      if (saved) restoreReadingScroll(saved.relPath, saved.scrollTop)
    }
    if (next !== 'preview' && openMeta && !docSourceMeta) {
      await loadSource(openMeta.relPath)
    }
  }

  async function toggleCheckbox(byteOffset: number) {
    if (checkboxBusy || secureOperations || !active || !openMeta) {
      return
    }
    checkboxBusy = true
    const protectedNote = docMeta?.security === 'unlocked'
    if (protectedNote) secureOperations += 1
    const projectId = active.id
    const relPath = openMeta.relPath
    try {
      if (!docSourceMeta) {
        await loadSource(relPath)
      }
      if (!docSourceMeta || openMeta.relPath !== relPath) {
        return
      }
      if (!docSourceMeta.writable) {
        showError(docSourceMeta.readonlyReason ?? 'This file cannot be edited.')
        return
      }
      const current = draftText
      const next = toggleTaskAt(current, byteOffset)
      if (next === null) {
        showError('That checkbox is no longer in the file.')
        return
      }
      const written = await docSave(
        projectId,
        relPath,
        next,
        docMeta?.hash ?? '',
        {
          eol: docSourceMeta.eol,
          bom: docSourceMeta.bom,
          trailingNewline: docSourceMeta.trailingNewline,
        },
      )
      if (docMeta && openMeta.relPath === relPath) {
        docMeta = { ...docMeta, hash: written.hash, size: written.size }
      }
      ignoredExternal = { relPath, hash: written.hash }
      if (docSourceMeta && openMeta?.relPath === relPath) {
        docSourceMeta = { ...docSourceMeta, text: next }
        draftText = next
      }
      if (viewMode === 'preview') {
        await openDocument(
          relPath,
          true,
          'keep',
          undefined,
          undefined,
          undefined,
          true,
        )
        return
      }
      const caret = new TextDecoder().decode(
        new TextEncoder().encode(next).subarray(0, byteOffset),
      ).length
      editorApi?.setTextAndSelection(next, caret, caret)
      const opened = await docOpen(projectId, relPath)
      if (openMeta?.relPath === relPath) {
        html = opened.firstChunk ?? ''
        docMeta = opened.meta
      }
    } catch (cause) {
      showError(errorMessage(cause))
    } finally {
      checkboxBusy = false
      if (protectedNote) secureOperations -= 1
    }
  }

  async function highlightSelection(
    selection: HighlightSelection,
    color: string | null,
  ) {
    if (!active || !openMeta || !isMarkdownPath(openMeta.relPath)) return
    const projectId = active.id
    const relPath = openMeta.relPath
    const generation = documentGeneration
    const stillOpen = () =>
      documentGeneration === generation &&
      docMeta?.security !== 'locked' &&
      active?.id === projectId &&
      openMeta?.relPath === relPath
    if (!docSourceMeta) {
      const source = await docSource(projectId, relPath)
      if (!stillOpen()) return
      if (!docSourceMeta) {
        docSourceMeta = source
        draftText = source.text
      }
    }
    if (!docSourceMeta.writable)
      throw new Error(
        docSourceMeta.readonlyReason ?? 'This file cannot be edited.',
      )
    const text = draftText
    const mapped = await docHighlightSource(text)
    const ranges = mapHighlightSelection(selection, mapped)
    const next = await docHighlight(text, ranges, color)
    if (!stillOpen()) return
    if (draftText !== text)
      throw new Error('The document changed. Select the text again.')
    if (next === text) return
    editorOpened = true
    if (!(await waitForEditor()) || !editorApi)
      throw new Error('The editor could not be opened. Try highlighting again.')
    if (!stillOpen() || draftText !== text)
      throw new Error('The document changed. Select the text again.')
    editorApi.setDoc(next, true)
    draftText = next
  }

  async function saveDocument() {
    const current = snapshotCurrentTab()
    if (!current?.docSourceMeta)
      throw new Error('Open a document in the editor first.')
    await saveTab(current)
  }

  async function saveTab(tab: DocTab) {
    const {
      projectId,
      relPath,
      docMeta: base,
      docSourceMeta: source,
      draftText: text,
    } = tab
    if (!source?.writable || !base)
      throw new Error(source?.readonlyReason ?? 'This file cannot be saved.')
    const key = tabKey(tab)
    const pending = pendingSaves.get(key)
    if (pending) {
      await pending
      const current = findOpenTab(tab)
      if (current && tabHasUnsavedDraft(current)) await saveTab(current)
      return
    }
    const protectedNote = base.security === 'unlocked'
    if (protectedNote) secureOperations += 1
    const saving = docSave(projectId, relPath, text, base.hash, {
      eol: source.eol,
      bom: source.bom,
      trailingNewline: source.trailingNewline,
    }).then((written) => {
      const savedMeta = { hash: written.hash, size: written.size }
      if (
        sameTab(openMeta, tab) &&
        docMeta?.hash === base.hash &&
        docSourceMeta
      ) {
        docMeta = { ...docMeta, ...savedMeta }
        docSourceMeta = { ...docSourceMeta, text }
      }
      tabs = tabs.map((item) =>
        sameTab(item, tab) &&
        item.docMeta?.hash === base.hash &&
        item.docSourceMeta
          ? {
              ...item,
              docMeta: { ...item.docMeta, ...savedMeta },
              docSourceMeta: { ...item.docSourceMeta, text },
            }
          : item,
      )
    })
    pendingSaves.set(key, saving)
    try {
      await saving
    } finally {
      pendingSaves.delete(key)
      if (protectedNote) secureOperations -= 1
    }
  }

  async function waitForEditor(ms = 1500): Promise<boolean> {
    if (editorApi) {
      return true
    }
    await tick()
    const deadline = Date.now() + ms
    while (!editorApi && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 20))
    }
    return Boolean(editorApi)
  }

  async function ensureEditorSource(): Promise<boolean> {
    if (!active || !openMeta) {
      showError('Open a document first.')
      return false
    }
    if (viewMode === 'preview') {
      await setViewMode('editor')
    }
    if (!docSourceMeta) {
      await loadSource(openMeta.relPath)
    }
    await waitForEditor()
    return Boolean(openMeta && docSourceMeta)
  }

  async function formatDocument() {
    const generation = documentGeneration
    if (
      !(await ensureEditorSource()) ||
      generation !== documentGeneration ||
      !openMeta ||
      !docSourceMeta
    ) {
      return
    }
    if (!docSourceMeta.writable) {
      showError(
        docSourceMeta.readonlyReason ?? 'This file cannot be formatted.',
      )
      return
    }
    const text = draftText
    const formatted = await textFormat(openMeta.relPath, text)
    if (generation !== documentGeneration || draftText !== text) return
    if (formatted === text) {
      showError('Already formatted.')
      return
    }
    const caret = editorApi?.selection()?.start ?? draftText.length
    draftText = formatted
    const next = Math.min(caret, formatted.length)
    editorApi?.setTextAndSelection(formatted, next, next)
    showError('Formatted.')
  }

  async function applyEditorCommand(id: string) {
    if (viewMode === 'preview') {
      await setViewMode('editor')
    }
    if (!openMeta || !isMarkdownPath(openMeta.relPath)) {
      showError('Open a Markdown document first.')
      return
    }
    if (!docSourceMeta) {
      await loadSource(openMeta.relPath)
    }
    const range = editorApi?.selection()
    const start = range?.start ?? draftText.length
    const end = range?.end ?? draftText.length
    const next = applyMarkdownCommand(draftText, start, end, id)
    draftText = next.text
    editorApi?.setTextAndSelection(next.text, next.start, next.end)
    requestAnimationFrame(() => {
      editorApi?.focus()
    })
  }

  async function openDocument(
    relPath: string,
    forceReload = false,
    mode: TabOpenMode = 'keep',
    nextView?: ViewMode,
    anchor?: string,
    scrollAtClick?: number,
    allowSecureOperation = false,
  ) {
    if (
      !active ||
      (!allowSecureOperation && (secureOperations || closingDocuments))
    )
      return
    const generation = ++documentGeneration
    const target = { projectId: active.id, relPath }
    const switching = !sameTab(openMeta, target)
    workspacePage = 'document'
    const cached = !forceReload ? findOpenTab(target) : null
    if (cached?.docMeta) {
      const shown = {
        ...cached,
        viewMode: viewForDocument(
          relPath,
          modeForTab(cached.viewMode, nextView, viewMode),
        ),
      }
      if (switching) {
        persistCurrentTab(scrollAtClick)
        restoreTab(shown)
      } else if (nextView && shown.viewMode !== viewMode) {
        await setViewMode(shown.viewMode)
      }
      if (generation !== documentGeneration) return
      tabs = placeDocTab(tabs, shown, mode)
      if (shown.viewMode !== 'preview' && !docSourceMeta)
        await loadSource(relPath)
      if (generation === documentGeneration && anchor)
        revealAnchor(relPath, anchor)
      return
    }

    try {
      const opened = await docOpen(target.projectId, relPath)
      if (generation !== documentGeneration) return
      const nextScroll = switching ? 0 : (previewScrollTop() ?? 0)
      if (switching) persistCurrentTab(scrollAtClick)
      const nextMode = modeForTab(undefined, nextView, viewMode)
      clearCurrentDocument(false)
      viewMode =
        opened.meta.security === 'locked'
          ? 'preview'
          : viewForDocument(relPath, nextMode)
      if (opened.meta.security !== 'plain') mode = 'pin'
      if (viewMode !== 'preview') editorOpened = true
      docMeta = opened.meta
      openMeta = {
        projectId: opened.meta.projectId,
        relPath: opened.meta.relPath,
      }
      html = opened.firstChunk ?? ''
      setSelection([fileNode(openMeta.relPath)])
      revealRelPath = openMeta.relPath
      const snap = snapshotCurrentTab()
      if (snap)
        tabs = placeDocTab(tabs, { ...snap, scrollTop: nextScroll }, mode)
      if (viewMode !== 'preview') await loadSource(openMeta.relPath)
      if (generation !== documentGeneration) return
      if (switching && anchor) revealAnchor(relPath, anchor)
      else restoreReadingScroll(relPath, nextScroll)
    } catch (cause) {
      if (generation !== documentGeneration) return
      if (!openMeta) docMissing = true
      throw cause
    }
  }

  function persistCurrentTab(scrollAtClick?: number) {
    const leaving = snapshotCurrentTab()
    if (leaving && scrollAtClick != null) {
      leaving.scrollTop = scrollBeforeLink(scrollAtClick, leaving.scrollTop)
    }
    tabs = persistLeavingTab(tabs, leaving)
  }

  function applyOpenRename(projectId: string, from: string, to: string) {
    if (active?.id !== projectId) {
      tabs = retitleTab(tabs, projectId, from, to)
      return
    }
    const snap = snapshotCurrentTab()
    if (snap) {
      tabs = placeDocTab(tabs, snap, 'keep')
    }
    const followed = followOpenRename(
      tabs,
      active.id,
      openMeta?.relPath ?? null,
      docMeta,
      from,
      to,
    )
    tabs = followed.tabs
    if (openMeta && followed.openRelPath) {
      openMeta = { ...openMeta, relPath: followed.openRelPath }
    }
    docMeta = followed.docMeta
    if (revealRelPath) {
      revealRelPath = followRenamedPath(revealRelPath, from, to)
    }
    if (ignoredExternal) {
      ignoredExternal = {
        ...ignoredExternal,
        relPath: followRenamedPath(ignoredExternal.relPath, from, to),
      }
    }
    externalPrompt = promptAfterRename(externalPrompt, from, to)
  }

  function savedEditorPosition(
    saved = tabs.find((tab) => sameTab(openMeta, tab)),
  ) {
    return docSourceMeta && saved?.draftText === draftText
      ? saved.editorPosition
      : undefined
  }

  function snapshotCurrentTab(): DocTab | null {
    if (!openMeta) {
      return null
    }
    const saved = tabs.find((tab) => sameTab(openMeta, tab))
    return {
      ...openMeta,
      title: tabTitle(openMeta.relPath),
      html,
      docMeta,
      docSourceMeta,
      draftText,
      preview: saved?.preview ?? false,
      viewMode,
      editorPosition:
        (viewMode !== 'preview' ? editorApi?.position() : undefined) ??
        savedEditorPosition(saved),
      scrollTop:
        pendingReadingScroll?.scrollTop ??
        previewScrollTop() ??
        saved?.scrollTop ??
        0,
    }
  }

  let pendingReadingScroll: { relPath: string; scrollTop: number } | null = null
  let pendingAnchor: { relPath: string; id: string } | null = null

  function pinReadingScroll(scrollTop: number) {
    const top = readingScrollTop({ scrollTop })
    const scroller = articleEl?.parentElement
    if (scroller && top > 0) {
      scroller.scrollTop = top
    }
    if (!openMeta) {
      return
    }
    tabs = tabs.map((tab) =>
      sameTab(openMeta, tab) ? { ...tab, scrollTop: top } : tab,
    )
  }

  function revealAnchor(relPath: string, id: string) {
    pendingReadingScroll = null
    pendingAnchor = { relPath, id }
    let frames = 0
    let hits = 0
    const step = () => {
      if (openMeta?.relPath !== relPath) {
        if (pendingAnchor?.relPath === relPath && pendingAnchor.id === id) {
          pendingAnchor = null
        }
        return
      }
      if (pendingAnchor?.relPath !== relPath || pendingAnchor.id !== id) {
        return
      }
      if (scrollAnchorIntoPreview(id)) {
        hits += 1
      }
      frames += 1
      if ((hits >= 3 && frames >= 4) || frames >= 24) {
        if (hits > 0) {
          pendingAnchor = null
        }
        return
      }
      requestAnimationFrame(step)
    }
    void tick().then(step)
  }

  function scrollAnchorIntoPreview(id: string): boolean {
    const scroller = articleEl?.parentElement
    const node = articleEl?.querySelector(`#${CSS.escape(id)}`)
    if (!scroller || !(node instanceof HTMLElement)) {
      return false
    }
    const top =
      node.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top +
      scroller.scrollTop
    scroller.scrollTop = Math.max(0, top)
    return true
  }

  function previewScrollTop(): number | null {
    const scroller = articleEl?.parentElement
    if (!scroller) {
      return null
    }
    return readingScrollTop(scroller)
  }

  function restoreReadingScroll(relPath: string, scrollTop: number) {
    pendingAnchor = null
    const pending = { relPath, scrollTop }
    pendingReadingScroll = pending
    let frames = 0
    const step = () => {
      if (pendingReadingScroll !== pending) {
        return
      }
      applyPendingReadingScroll()
      frames += 1
      if (pendingReadingScroll === pending && frames < 8) {
        requestAnimationFrame(step)
      }
    }
    void tick().then(step)
  }

  function applyPendingReadingScroll() {
    const pending = pendingReadingScroll
    if (!pending || openMeta?.relPath !== pending.relPath) {
      return
    }
    const scroller = articleEl?.parentElement
    if (!scroller) {
      return
    }
    applyReadingScroll(scroller, pending.scrollTop)
    if (
      pending.scrollTop === 0 ||
      scroller.scrollTop >= pending.scrollTop - 1
    ) {
      pendingReadingScroll = null
    }
  }

  function restoreTab(tab: DocTab) {
    clearCurrentDocument(false)
    workspacePage = 'document'
    viewMode = viewForDocument(tab.relPath, tab.viewMode)
    if (viewMode !== 'preview') {
      editorOpened = true
    }
    openMeta = { projectId: tab.projectId, relPath: tab.relPath }
    html = tab.html
    docMeta = tab.docMeta
    docSourceMeta = tab.docSourceMeta
    draftText = tab.draftText
    docMissing = false
    revealRelPath = tab.relPath
    setSelection([fileNode(tab.relPath)])
    if (viewMode !== 'editor') restoreReadingScroll(tab.relPath, tab.scrollTop)
  }

  async function closeTab(target: TabPath) {
    if (secureOperations || closingDocuments) return
    const tab = findOpenTab(target)
    if (!tab) return
    closingDocuments = true
    const protectedNote = tab.docMeta?.security === 'unlocked'
    try {
      if (!(await confirmClose(target))) return
      if (protectedNote) await docLock(target.projectId, target.relPath)
      const next = sameTab(openMeta, target)
        ? nextAfterClose(tabs, target)
        : null
      tabs = removeTab(tabs, target)
      if (sameTab(openMeta, target)) clearCurrentDocument()
      closingDocuments = false
      if (next) await selectDocTab(next)
    } catch (cause) {
      showError(errorMessage(cause))
    } finally {
      closingDocuments = false
    }
  }

  function closeActiveTab() {
    const target = closeActiveTarget(workspacePage, openMeta?.relPath ?? null)
    if (target.kind === 'workspace') {
      closeWorkspacePage(target.page)
    } else if (openMeta && target.kind === 'document') {
      void closeTab(openMeta)
    }
  }

  function closeWorkspacePage(page: WorkspaceTab) {
    if (page === 'library' && libraryPane && !libraryPane.requestClose()) {
      workspacePage = 'library'
      return
    }
    finishCloseWorkspacePage(page)
  }

  function finishCloseWorkspacePage(page: WorkspaceTab) {
    workspaceTabs = closeWorkspaceTab(workspaceTabs, page)
    if (workspacePage === page) {
      workspacePage = workspaceTabs.at(-1) ?? 'document'
    }
  }

  let openingDrop = false
  async function handleDrop(paths: string[]) {
    dragging = false
    finderDropRel = null
    projectDropId = null
    if (openingDrop || secureOperations || closingDocuments) return
    openingDrop = true
    try {
      const opened = await openFileDrop(paths)
      if (opened.length === 0) return
      await loadProjects()
      projectsReload += 1
      for (const item of opened) {
        try {
          await activateProject(item.project, item.openRelPath, {
            mode: 'pin',
          })
        } catch (cause) {
          showError(errorMessage(cause))
        }
      }
    } catch (cause) {
      showError(errorMessage(cause))
    } finally {
      openingDrop = false
    }
  }

  function applyTreeDragAt(x: number, y: number, copy: boolean): boolean {
    const drag = peekTreeDrag()
    if (!drag) {
      return false
    }
    const site = acceptTreeDrop(drag.paths, treeDropSiteAt(x, y))
    if (!site) {
      return false
    }
    if (site.kind === 'project') {
      return dropTreeOnProject(site.id, copy)
    }
    if (!claimTreeDrop(drag.projectId, drag.paths)) {
      return false
    }
    void transfer(copy ? 'copy' : 'move', drag.paths, site.dir).catch(
      (cause) => {
        showError(errorMessage(cause))
      },
    )
    return true
  }

  function dropTreeOnProject(destId: string | null, copy: boolean): boolean {
    const drag = peekTreeDrag()
    if (!drag || !destId) {
      return false
    }
    const dest = projects.find((project) => project.id === destId)
    if (!dest || dest.available === false) {
      return false
    }
    void transferAcross(dest, drag.projectId, drag.paths, copy).catch(
      (cause) => {
        showError(errorMessage(cause))
      },
    )
    return true
  }

  function appendChunk(payload: {
    projectId: string
    relPath: string
    html: string
  }) {
    if (
      (docMeta?.security && docMeta.security !== 'plain') ||
      viewMode === 'split' ||
      docSourceMeta
    ) {
      return
    }
    if (
      openMeta &&
      payload.projectId === openMeta.projectId &&
      payload.relPath === openMeta.relPath
    ) {
      html += payload.html
      const anchorId = pendingAnchor?.id
      if (pendingAnchor?.relPath === payload.relPath && anchorId) {
        void tick().then(() => {
          if (pendingAnchor?.id === anchorId) {
            scrollAnchorIntoPreview(anchorId)
          }
        })
      }
      if (pendingReadingScroll?.relPath === payload.relPath) {
        void tick().then(() => {
          applyPendingReadingScroll()
          requestAnimationFrame(() => {
            applyPendingReadingScroll()
          })
        })
      }
    }
  }

  onMount(() => {
    if (typeof window === 'undefined' || !('__TAURI_INTERNALS__' in window)) {
      return
    }

    const stops: Array<() => void> = []
    let eventsReady: Promise<void> = Promise.resolve()

    void (async () => {
      try {
        const [config, css, infos, version] = await Promise.all([
          configGet(),
          themesCss(),
          themesList(),
          getAppVersion(),
        ])
        let style = document.getElementById('theme-tokens')
        if (!style) {
          style = document.createElement('style')
          style.id = 'theme-tokens'
          document.head.appendChild(style)
        }
        style.textContent = css
        themeInfos = infos
        appVersion = version
        applyConfig(config)
        viewMode = config.viewer.default_mode
        if (viewMode !== 'preview') {
          editorOpened = true
        }
        const preferred = await loadProjects()
        const restored = await sessionRestore()
        for (const notice of restored.notices) {
          noteQuietly(notice)
        }
        const saved = restored.project_id
          ? projects.find((project) => project.id === restored.project_id)
          : undefined
        if (saved) {
          await activateProject(saved, null, { skipFile: true })
          workspaceTabs = restored.workspace_tabs.filter(
            (tab): tab is WorkspaceTab =>
              tab === 'assistant' ||
              tab === 'dashboard' ||
              tab === 'graph' ||
              tab === 'library' ||
              tab === 'tags',
          )
          for (const tab of tabsToReopen(
            restored.tabs,
            saved.id,
            restored.active_rel_path,
          )) {
            try {
              const projectId = tab.project_id ?? saved.id
              const owner =
                projects.find((project) => project.id === projectId) ??
                (await projectsGet(projectId))
              await activateProject(owner, tab.rel_path, {
                mode: tab.preview ? 'preview' : 'pin',
                viewMode:
                  savedViewMode(tab.view_mode) ??
                  savedViewMode(restored.view_mode),
              })
            } catch (cause) {
              noteQuietly(errorMessage(cause))
            }
          }
          if (active?.id !== saved.id || !restored.active_rel_path) {
            await activateProject(saved, null, { skipFile: true })
          }
          if (
            restored.page === 'assistant' &&
            workspaceTabs.includes('assistant')
          ) {
            workspacePage = 'assistant'
          } else if (
            restored.page === 'dashboard' &&
            workspaceTabs.includes('dashboard')
          ) {
            workspacePage = 'dashboard'
          } else if (
            restored.page === 'graph' &&
            workspaceTabs.includes('graph')
          ) {
            workspacePage = 'graph'
          } else if (
            restored.page === 'library' &&
            workspaceTabs.includes('library')
          ) {
            workspacePage = 'library'
          } else if (
            restored.page === 'tags' &&
            workspaceTabs.includes('tags')
          ) {
            workspacePage = 'tags'
          }
        } else if (preferred && preferred.available !== false) {
          await activateProject(preferred)
        } else {
          const fallback = projects.find(
            (project) => project.available !== false,
          )
          if (fallback) {
            await activateProject(fallback)
          }
        }
        await eventsReady.catch((cause) => {
          showError(errorMessage(cause))
        })
        await drainExternalOpens()
        sessionReady = true
        writeSession(currentSession())
        if (config.updates.check_on_launch) {
          void checkUpdatesOnLaunch()
        }
      } catch (cause) {
        showError(errorMessage(cause))
        await eventsReady.catch(() => {})
        try {
          await drainExternalOpens()
        } catch (openError) {
          showError(errorMessage(openError))
        }
        sessionReady = true
      }
    })()

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onScheme = () => {
      if (appConfig) {
        applyTheme(appConfig)
      }
    }
    media.addEventListener('change', onScheme)
    stops.push(() => media.removeEventListener('change', onScheme))

    eventsReady = import('@tauri-apps/api/event')
      .then(({ listen }) =>
        Promise.all([
          listen('menu://action', (event) => {
            void handleMenu(menuActionId(event.payload)).catch((cause) => {
              showError(errorMessage(cause))
            })
          }),
          listen<{ projectId: string; relPath: string; html: string }>(
            'doc://chunk',
            (event) => {
              appendChunk(event.payload)
            },
          ),
          listen<FsChangedEvent>('fs://changed', (event) => {
            applyWatch(event.payload)
          }),
          listen<AgentClientEvent>('agent://event', (event) => {
            applyAgentEvent(event.payload)
          }),
          listen('open://external', () => {
            if (!sessionReady) return
            void drainExternalOpens().catch((cause) => {
              showError(errorMessage(cause))
            })
          }),
        ]),
      )
      .then((unlistens) => {
        for (const unlisten of unlistens) stops.push(unlisten)
      })

    void import('@tauri-apps/api/webview')
      .then(({ getCurrentWebview }) =>
        getCurrentWebview().onDragDropEvent((event) => {
          const position =
            'position' in event.payload ? event.payload.position : undefined
          const treeDrag = peekTreeDrag()
          switch (event.payload.type) {
            case 'enter':
            case 'over': {
              const point = logicalDragPoint(
                position,
                window.devicePixelRatio || 1,
              )
              if (treeDrag) {
                dragging = false
                projectDropId = projectIdAtPoint(point.x, point.y)
                finderDropRel = projectDropId
                  ? null
                  : dropDirAtPoint(point.x, point.y)
                break
              }
              dragging = true
              projectDropId = null
              finderDropRel = null
              break
            }
            case 'leave':
              dragging = false
              finderDropRel = null
              projectDropId = null
              break
            case 'drop': {
              const point = logicalDragPoint(
                position,
                window.devicePixelRatio || 1,
              )
              if (treeDrag) {
                dragging = false
                finderDropRel = null
                projectDropId = null
                applyTreeDragAt(point.x, point.y, peekTreeDragCopy())
                break
              }
              void handleDrop(event.payload.paths)
              break
            }
            default:
              dragging = false
              finderDropRel = null
              projectDropId = null
          }
        }),
      )
      .then((unlisten) => stops.push(unlisten))
      .catch((cause) => {
        showError(errorMessage(cause))
      })

    return () => {
      for (const stop of stops) {
        stop()
      }
    }
  })
</script>

<svelte:head>
  <title>{documentTitle}</title>
</svelte:head>

<svelte:window
  onpointermove={(event) => {
    if (peekTreeDrag()) {
      projectDropId = projectIdAtPoint(event.clientX, event.clientY)
    }
    if (!resizeStart) {
      return
    }
    applyPanelDrag(
      resizeStart.kind,
      resizeStart.width + event.clientX - resizeStart.x,
    )
  }}
  onpointerup={() => {
    if (!resizeStart) {
      return
    }
    const kind = resizeStart.kind
    const width =
      kind === 'sidebar'
        ? sidebarWidth
        : kind === 'tree'
          ? treeWidth
          : kind === 'toc'
            ? tocWidth
            : editorWidth
    resizeStart = null
    void persistPanelWidth(kind, width).catch((cause) => {
      showError(errorMessage(cause))
    })
  }}
  onkeydown={(event) => {
    const typing =
      event.target instanceof Element &&
      event.target.closest('input, textarea, [contenteditable="true"]')
    if (
      !typing &&
      viewMode !== 'editor' &&
      (event.metaKey || event.ctrlKey) &&
      event.key.toLowerCase() === 'z' &&
      editorApi
    ) {
      event.preventDefault()
      if (event.shiftKey) editorApi.redo()
      else editorApi.undo()
      return
    }
    if (event.key === 'Escape') {
      destMode = null
    }
    if ((event.metaKey || event.ctrlKey) && event.key === ',') {
      event.preventDefault()
      void openSettings()
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'g') {
      event.preventDefault()
      if (!html) {
        return
      }
      if (viewMode === 'editor') {
        void setViewMode('split')
      }
      findOpen = true
    }
  }}
  ondragover={(event) => {
    event.preventDefault()
    if (peekTreeDrag()) {
      projectDropId = projectIdAtPoint(event.clientX, event.clientY)
      return
    }
    if (isExternalFileDrag(event.dataTransfer)) {
      dragging = true
    }
  }}
  ondragleave={(event) => {
    if (event.relatedTarget === null) {
      dragging = false
    }
  }}
  ondrop={(event) => {
    event.preventDefault()
    if (peekTreeDrag()) {
      dragging = false
      projectDropId = null
      applyTreeDragAt(
        event.clientX,
        event.clientY,
        event.altKey || peekTreeDragCopy(),
      )
      return
    }
    const paths = pathsFromDataTransfer(event.dataTransfer)
    if (paths.length === 0) {
      dragging = false
      return
    }
    void handleDrop(paths)
  }}
/>

<div
  class="shell"
  class:dragging
  class:resizing={resizeStart !== null}
  style:--sidebar-w="{sidebarWidth}px"
  style:--tree-w="{treeWidth}px"
  style:--toc-w="{tocWidth}px"
  style:--editor-w="{editorWidth}px"
  style:--font-size="{fontSize}px"
  style:--line-height={lineHeight}
  style:--measure-ch={measureCh}
  style:--font-body={`"${bodyFont}", "Iowan Old Style", Palatino, serif`}
  style:--font-mono={`"${monoFont}", ui-monospace, monospace`}
  style:--traffic-pad={usesTrafficLights() ? '88px' : '0px'}
>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <header
    class="titlebar"
    onpointerdown={(event) => {
      if (event.button !== 0 || event.detail > 1) {
        return
      }
      const target = event.target
      if (
        target instanceof Element &&
        target.closest('button, input, select, textarea, a')
      ) {
        return
      }
      void startWindowDrag().catch((cause) => {
        showError(errorMessage(cause))
      })
    }}
  >
    <div class="titlebar-drag" data-tauri-drag-region></div>
    <ChromeToolbar
      mode={viewMode}
      page={workspacePage}
      hasDocument={Boolean(openMeta)}
      canSave={Boolean(openMeta && docSourceMeta?.writable)}
      canFormat={Boolean(
        docSourceMeta?.writable && isMarkdownPath(openMeta?.relPath ?? ''),
      )}
      canFormatDocument={Boolean(
        openMeta &&
        (docSourceMeta?.writable ?? docMeta?.writable) &&
        (isMarkdownPath(openMeta.relPath) || isConfigPath(openMeta.relPath)),
      )}
      security={docMeta?.security ?? 'plain'}
      canProtect={Boolean(active) && !secureOperations}
      canEdit={docMeta?.security !== 'locked' &&
        !isPreviewOnlyPath(openMeta?.relPath ?? '')}
      readingZoom={previewZoom}
      onmode={(mode) => {
        workspacePage = 'document'
        void setViewMode(mode).catch((cause) => {
          showError(errorMessage(cause))
        })
      }}
      oncommand={(id) => {
        void handleMenu(id).catch((cause) => {
          showError(errorMessage(cause))
        })
      }}
    />
  </header>
  <div class="columns">
    {#if projectsHidden}
      <aside class="projects-rail">
        <button
          type="button"
          title="Show projects (⌘1)"
          aria-label="Show projects"
          aria-expanded="false"
          onclick={() => (projectsHidden = false)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path
              d="M6 3.5 10.5 8 6 12.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span>Projects</span>
        </button>
      </aside>
    {:else}
      <aside class="projects-pane" aria-label="Projects">
        <Projects
          activeId={active?.id ?? null}
          reloadSeq={projectsReload}
          externalDropId={projectDropId}
          oncollapse={() => (projectsHidden = true)}
          onopen={(project) => {
            void activateProject(project).catch((cause) => {
              showError(errorMessage(cause))
            })
          }}
          onerror={(message) => {
            showError(message)
          }}
          onadd={() => void pickOpen('folder')}
          onfilesdrop={(project, payload) => {
            void transferAcross(
              project,
              payload.projectId,
              payload.paths,
              payload.copy,
            ).catch((cause) => {
              showError(errorMessage(cause))
            })
          }}
          onchangefolder={allowProjectChange}
          onrelocated={(project) => {
            projects = projects.map((item) =>
              item.id === project.id ? project : item,
            )
            tabs = tabs.filter((tab) => tab.projectId !== project.id)
            if (active?.id === project.id) {
              clearCurrentDocument()
              void activateProject(project).catch((cause) =>
                showError(errorMessage(cause)),
              )
            }
          }}
          onremoved={(id) => {
            tabs = tabs.filter((tab) => tab.projectId !== id)
            if (active?.id === id) {
              clearCurrentDocument()
              active = null
            }
            projectsReload += 1
            void loadProjects()
              .then((preferred) => {
                if (active) return
                const next = tabs.at(-1)
                if (next) return selectDocTab(next)
                if (preferred) return activateProject(preferred)
              })
              .catch((cause) => showError(errorMessage(cause)))
          }}
        />
      </aside>
      <div
        class="resize"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize projects"
        onpointerdown={(event) => {
          event.preventDefault()
          resizeStart = {
            kind: 'sidebar',
            x: event.clientX,
            width: sidebarWidth,
          }
        }}
      ></div>
    {/if}

    {#if !treeHidden}
      <aside class="tree-pane" aria-label="File tree">
        {#if active}
          <h1 class="project-name">{active.name}</h1>
        {:else if projectsHidden}
          <h1 class="project-name">1537paperstreet</h1>
        {/if}

        {#if active}
          <Tree
            project={active}
            {selectedRelPaths}
            {revealRelPath}
            initialExpanded={expandedSeed}
            {confirmDelete}
            reloadToken={treeReload}
            {destMode}
            {watchSeq}
            {watchDirs}
            externalDropRel={finderDropRel}
            {dirtyRelPaths}
            onerror={(message) => {
              showError(message)
            }}
            onselect={(nodes) => {
              setSelection(nodes)
            }}
            ontrashed={(projectId, paths) =>
              void applyTrashed(projectId, paths)}
            onopen={(relPath, mode = 'preview') => {
              void openDocument(relPath, false, mode).catch((cause) => {
                showError(errorMessage(cause))
              })
            }}
            onsearch={(relPath) => {
              contentScope = relPath
              contentSearchOpen = true
            }}
            onrenamed={applyOpenRename}
            onexpanded={(paths) => {
              if (!active) {
                return
              }
              void treeExpandedSet(active.id, paths).catch((cause) => {
                showError(errorMessage(cause))
              })
            }}
            ontransfer={(mode, from, toDir) => {
              void transfer(mode, from, toDir).catch((cause) => {
                showError(errorMessage(cause))
              })
            }}
            onprojectdrop={(id, copy) => {
              dropTreeOnProject(id, copy)
            }}
          />
        {:else}
          <p class="hint">
            Select a project, or drop files or folders onto the window.
          </p>
        {/if}
      </aside>
      <div
        class="resize"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize file tree"
        onpointerdown={(event) => {
          event.preventDefault()
          resizeStart = { kind: 'tree', x: event.clientX, width: treeWidth }
        }}
      ></div>
    {/if}

    <main>
      <DocTabs
        {tabs}
        {workspaceTabs}
        page={workspacePage}
        activeTab={openMeta}
        {projects}
        onpage={(page) => {
          if (page === 'tags') {
            openTags()
            return
          }
          if (page === 'library') {
            openLibrary()
            return
          }
          if (page === 'graph') {
            openGraph()
            return
          }
          if (page === 'assistant') {
            void openAssistant().catch((cause) => {
              showError(errorMessage(cause))
            })
            return
          }
          if (page === 'dashboard') {
            void openDashboard().catch((cause) => {
              showError(errorMessage(cause))
            })
          }
        }}
        onclosepage={closeWorkspacePage}
        onselect={(tab) => {
          void selectDocTab(tab).catch((cause) =>
            showError(errorMessage(cause)),
          )
        }}
        onpin={(tab) => {
          void selectDocTab(tab, 'pin').catch((cause) =>
            showError(errorMessage(cause)),
          )
        }}
        onclose={closeTab}
      />
      {#if workspaceTabs.includes('tags')}
        <div class="tags-page-host" hidden={workspacePage !== 'tags'}>
          {#await import('./panes/Tags.svelte')}
            <p class="hint">Opening Tags Cloud…</p>
          {:then module}
            <module.default
              active={workspacePage === 'tags'}
              {watchSeq}
              projectsRevision={projectsReload +
                ':' +
                projects
                  .map((project) => project.id + project.path + project.name)
                  .join('\0')}
              onopen={openWorkspaceNote}
            />
          {:catch cause}<p class="hint">{errorMessage(cause)}</p>{/await}
        </div>
      {/if}
      {#if workspaceTabs.includes('library')}
        <div class="library-page" hidden={workspacePage !== 'library'}>
          {#await import('./panes/Library.svelte')}
            <p class="hint">Opening Library…</p>
          {:then module}
            <module.default
              bind:this={libraryPane}
              projectId={active?.id ?? null}
              projectName={active?.name ?? ''}
              active={workspacePage === 'library'}
              {watchSeq}
              onopen={openWorkspaceNote}
              oncontext={useLibraryContext}
              onclose={() => finishCloseWorkspacePage('library')}
            />
          {:catch cause}<p class="hint">{errorMessage(cause)}</p>{/await}
        </div>
      {/if}
      {#if workspacePage === 'assistant'}
        <Assistant
          servers={appConfig?.agents.servers ?? []}
          history={assistantHistory}
          projectOpen={Boolean(active)}
          busy={assistantBusy}
          models={assistantModels}
          transcript={assistantTranscript}
          permissionPrompt={assistantPermit}
          selectedServerId={assistantServerId}
          permission={assistantPermission}
          selectedModelId={assistantModelId}
          bind:composer={assistantComposer}
          error={assistantError}
          onconfigure={() => {
            void openSettings({ agents: true })
          }}
          onserver={(id) => {
            assistantServerId = id
            if (!appConfig) {
              return
            }
            appConfig.agents.default_server_id = id
            void configSet(appConfig).catch((cause) => {
              showError(errorMessage(cause))
            })
          }}
          onpermission={(value) => {
            assistantPermission = value
            if (!appConfig) {
              return
            }
            appConfig.agents.permission = value
            void configSet(appConfig).catch((cause) => {
              showError(errorMessage(cause))
            })
          }}
          onmodel={(id) => {
            assistantModelId = id
            void agentSetModel(id).catch((cause) => {
              assistantError = errorMessage(cause)
            })
          }}
          onnewchat={() => {
            void startAssistantChat()
          }}
          onsend={(text) => {
            void (async () => {
              if (!assistantTranscript) {
                const ok = await startAssistantChat()
                if (!ok) {
                  return
                }
              }
              await sendAssistantPrompt(text)
            })()
          }}
          oncancel={() => {
            void agentCancel().catch((cause) => {
              assistantError = errorMessage(cause)
            })
            assistantBusy = false
          }}
          onhistory={(text) => {
            assistantComposer = text
          }}
          onforget={(id) => {
            void (async () => {
              try {
                await agentPromptHistoryRemove(id)
                assistantHistory = await agentPromptHistory()
              } catch (cause) {
                assistantError = errorMessage(cause)
              }
            })()
          }}
          onclearhistory={() => {
            void (async () => {
              try {
                await agentPromptHistoryClear()
                assistantHistory = await agentPromptHistory()
              } catch (cause) {
                assistantError = errorMessage(cause)
              }
            })()
          }}
          onpermit={(id, optionId) => {
            assistantPermit = null
            void agentPermissionReply(id, optionId).catch((cause) => {
              assistantError = errorMessage(cause)
            })
          }}
        />
      {:else if workspacePage === 'graph'}
        {#await import('./panes/Graph.svelte')}
          <p class="hint">Opening graph…</p>
        {:then module}
          <module.default
            projectId={active?.id ?? null}
            projectName={active?.name ?? ''}
            {watchSeq}
            onopen={(path) => {
              void openDocument(path, false, 'pin').catch((cause) =>
                showError(errorMessage(cause)),
              )
            }}
          />
        {:catch cause}
          <p class="hint">{errorMessage(cause)}</p>
        {/await}
      {:else if workspacePage === 'dashboard'}
        <Dashboard
          snapshot={dashboardSnapshot}
          error={dashboardError}
          onrefresh={() => {
            void openDashboard()
          }}
          onassistant={() => {
            void openAssistant()
          }}
          onconfigure={() => {
            void openSettings({ agents: true })
          }}
        />
      {:else if workspacePage !== 'library' && workspacePage !== 'tags'}
        <div
          class="workspace"
          class:split={viewMode === 'split'}
          bind:this={workspaceEl}
        >
          {#if docMeta?.security === 'locked'}
            <div class="locked-note">
              <p>🔒 Encrypted note</p>
              <button onclick={() => showEncryption('unlock')}
                >Unlock note</button
              >
            </div>
          {/if}
          {#if findOpen}
            <FindBar
              root={articleEl ?? null}
              revision={html}
              onclose={() => (findOpen = false)}
            />
          {/if}
          {#if editorOpened && docSourceMeta}
            {#key `${openMeta?.projectId}:${openMeta?.relPath}`}
              <Editor
                position={savedEditorPosition()}
                bind:value={draftText}
                bind:api={editorApi}
                fileName={openMeta?.relPath ?? ''}
                writable={!closingDocuments &&
                  (docSourceMeta?.writable ?? false)}
                spellcheck={docMeta?.security !== 'unlocked' &&
                  (appConfig?.editor.spellcheck ?? true) &&
                  isMarkdownPath(openMeta?.relPath ?? '')}
                lineNumbers={appConfig?.editor.line_numbers ?? false}
                softWrap={appConfig?.editor.soft_wrap ?? true}
                indentUnit={appConfig?.editor.indent_unit ?? 2}
                hidden={viewMode === 'preview'}
              />
            {/key}
          {/if}
          {#if viewMode === 'split'}
            <div
              class="resize"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize editor"
              onpointerdown={(event) => {
                event.preventDefault()
                resizeStart = {
                  kind: 'editor',
                  x: event.clientX,
                  width: editorWidth,
                }
              }}
            ></div>
          {/if}
          {#if viewMode !== 'editor' && docMeta?.security !== 'locked'}
            {#key `${openMeta?.projectId}:${openMeta?.relPath}:${docMeta?.security}`}
              <Preview
                privateDocument={docMeta?.security === 'unlocked'}
                {html}
                sourcePosition={viewMode === 'split'
                  ? previewSourcePosition
                  : null}
                {emptyMessage}
                toc={docMeta?.toc ?? []}
                tocOpen={showToc}
                {tocWidth}
                banner={docMeta?.readonlyReason ?? null}
                themeId={activeThemeId}
                mermaidEnabled={appConfig?.viewer.mermaid_enabled ?? true}
                mathEnabled={appConfig?.viewer.math_enabled ?? true}
                previewFont={appConfig?.viewer.preview_font ?? ''}
                previewFontSize={appConfig?.viewer.preview_font_size ?? 0}
                previewBg={appConfig?.viewer.preview_bg ?? ''}
                previewFg={appConfig?.viewer.preview_fg ?? ''}
                readingZoom={previewZoom}
                {diagramWidth}
                {diagramHeight}
                {diagramZoom}
                {diagramLeft}
                {diagramTop}
                bind:articleEl
                ontoggle={(offset) => {
                  void toggleCheckbox(offset)
                }}
                onhighlight={docMeta?.writable &&
                openMeta &&
                isMarkdownPath(openMeta.relPath)
                  ? highlightSelection
                  : undefined}
                onnavigate={(href, scrollTop) => {
                  void navigate(href, scrollTop).catch((cause) => {
                    showError(errorMessage(cause))
                  })
                }}
                onsource={(line) => {
                  if (viewMode === 'split') {
                    editorApi?.scrollToLine(line)
                  }
                }}
                onerror={(message) => {
                  showError(
                    docMeta?.security === 'unlocked'
                      ? 'The protected preview could not complete this action.'
                      : message,
                  )
                }}
                ontoc={() => {
                  void toggleToc().catch((cause) => {
                    showError(errorMessage(cause))
                  })
                }}
                ontocresize={(event) => {
                  event.preventDefault()
                  resizeStart = {
                    kind: 'toc',
                    x: event.clientX,
                    width: tocWidth,
                  }
                }}
                ondiagramchrome={(next) => {
                  rememberDiagramChrome(next, next.immediate)
                }}
              />
            {/key}
          {/if}
        </div>
      {/if}
    </main>
  </div>

  {#if trashConfirm}
    <div class="confirm" role="dialog" aria-labelledby="app-trash-title">
      <div class="confirm-card">
        <p id="app-trash-title">
          {#if selectedNodes.length > 1}
            Move {selectedNodes.length} items to Trash?
          {:else}
            Move “{trashConfirm.name}” to Trash?
          {/if}
        </p>
        <div class="confirm-actions">
          <button type="button" onclick={() => (trashConfirm = null)}
            >Cancel</button
          >
          <button
            type="button"
            class="danger"
            onclick={() => {
              if (selectedNodes.length > 0) {
                void trashNodes(selectedNodes)
              } else if (trashConfirm) {
                void trashNodes([trashConfirm])
              }
            }}>Move to Trash</button
          >
        </div>
      </div>
    </div>
  {/if}

  {#if switchOpen}
    <QuickSwitch
      onopen={(project) => {
        void activateProject(project).catch((cause) => {
          showError(errorMessage(cause))
        })
      }}
      onclose={() => (switchOpen = false)}
      onerror={(message) => {
        showError(message)
      }}
    />
  {/if}

  {#if contentSearchOpen && active}
    <ContentSearch
      projectId={active.id}
      scope={contentScope}
      onopen={(relPath) => {
        revealRelPath = relPath
        void openDocument(relPath, false, 'pin').catch((cause) => {
          showError(errorMessage(cause))
        })
      }}
      onclose={() => (contentSearchOpen = false)}
      onerror={(message) => {
        showError(message)
      }}
    />
  {/if}

  {#if quickOpen && active}
    <QuickOpen
      projectId={active.id}
      onopen={(relPath) => {
        revealRelPath = relPath
        void openDocument(relPath, false, 'pin').catch((cause) => {
          showError(errorMessage(cause))
        })
      }}
      onclose={() => (quickOpen = false)}
      onerror={(message) => {
        showError(message)
      }}
    />
  {/if}

  {#if settingsOpen}
    {#if appConfig}
      <Settings
        config={appConfig}
        themes={themeInfos}
        onsave={(next) => {
          void configSet(next)
            .then(() => {
              applyConfig(next)
              settingsOpen = false
              treeReload += 1
            })
            .catch((cause) => {
              showError(errorMessage(cause))
            })
        }}
        onclose={() => (settingsOpen = false)}
        onlive={(next) => {
          void configSet(next)
            .then(() => {
              applyConfig(next)
            })
            .catch((cause) => {
              showError(errorMessage(cause))
            })
        }}
        focusAgents={settingsFocusAgents}
      />
    {:else}
      <div class="settings-loading" role="status">Loading settings…</div>
    {/if}
  {/if}

  {#if aboutOpen}
    {#key aboutCheckSeq}
      <About
        version={appVersion}
        autocheck={aboutAutocheck}
        onclose={() => {
          aboutOpen = false
          aboutAutocheck = false
        }}
        onopen={(url) => {
          void openUrl(url).catch((cause) => {
            showError(errorMessage(cause))
          })
        }}
        oncheck={() => updatesCheck()}
        oninstall={() => updatesInstall()}
        onrelaunch={async () => {
          if (await clearEncryptedTabs(true)) await updatesRelaunch()
        }}
      />
    {/key}
  {/if}

  {#if conflictNames.length > 0 && pendingTransfer}
    <Conflict
      names={conflictNames}
      onchoose={(strategy) => {
        const pending = pendingTransfer
        if (!pending) {
          return
        }
        void finishTransfer(
          pending.mode,
          pending.from,
          pending.toDir,
          strategy,
          pending.fromProjectId,
          pending.toProjectId,
        ).catch((cause) => {
          showError(errorMessage(cause))
        })
      }}
      oncancel={() => {
        pendingTransfer = null
        conflictNames = []
      }}
    />
  {/if}

  {#if externalPrompt}
    <ReloadDisk
      name={externalPrompt.name}
      dirty={externalPrompt.dirty}
      missing={externalPrompt.missing}
      onreload={() => {
        void reloadFromDisk().catch((cause) => {
          showError(errorMessage(cause))
        })
      }}
      onkeep={keepDiskVersion}
    />
  {/if}

  {#if dragging && finderDropRel === null}
    <div class="drop-overlay" role="status">
      Drop files or folders to open them
    </div>
  {/if}

  <MessageToasts
    toast={error}
    history={messageHistory}
    open={historyOpen}
    ondismiss={() => (error = '')}
    ontoggle={() => (historyOpen = !historyOpen)}
    onclose={() => (historyOpen = false)}
  />
</div>

{#if encryptionAction}
  {#key encryptionAction}
    <EncryptionDialog
      action={encryptionAction}
      path={encryptionPath}
      security={docMeta?.security ?? 'plain'}
      canEncrypt={Boolean(
        openMeta &&
        isMarkdownPath(openMeta.relPath) &&
        docMeta?.security !== 'locked',
      )}
      oncancel={closeEncryption}
      onsubmit={submitEncryption}
      onaction={(action) => {
        if (action === 'lock')
          void lockNote().catch((cause) => showError(errorMessage(cause)))
        else showEncryption(action)
      }}
    />
  {/key}
{/if}
{#if closePrompt}
  <SaveChangesDialog
    path={closePrompt.path}
    protectedNote={closePrompt.protectedNote}
    onchoose={(choice) => closePrompt?.resolve(choice)}
  />
{/if}

<style>
  .locked-note {
    display: grid;
    align-content: center;
    justify-items: center;
    gap: var(--space-3);
    min-height: 12rem;
    flex: 1;
  }
  .locked-note button {
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: var(--space-2) var(--space-4);
    background: var(--bg-elev);
    color: var(--fg);
  }
  .shell {
    display: flex;
    flex-direction: column;
    height: 100%;
    position: relative;
  }

  .titlebar {
    position: relative;
    height: var(--titlebar-h);
    min-height: var(--titlebar-h);
    flex: none;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    padding-inline: var(--traffic-pad) var(--space-3);
    background: color-mix(in srgb, var(--sidebar) 78%, var(--bg));
    border-block-end: 1px solid var(--border);
    z-index: 2;
  }

  .titlebar-drag {
    position: absolute;
    inset: 0;
    -webkit-app-region: drag;
  }

  .columns {
    display: flex;
    flex: 1;
    min-height: 0;
  }

  .projects-pane,
  .tree-pane {
    display: flex;
    flex-direction: column;
    min-width: 160px;
    max-width: 480px;
    flex: none;
    overflow: hidden;
    background: color-mix(in srgb, var(--sidebar) 78%, transparent);
  }

  .projects-pane {
    width: var(--sidebar-w);
    -webkit-app-region: no-drag;
  }

  .projects-rail {
    display: flex;
    flex: none;
    width: 36px;
    min-width: 36px;
    overflow: hidden;
    background: color-mix(in srgb, var(--sidebar) 78%, transparent);
    border-inline-end: 1px solid var(--border);
  }

  .projects-rail button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    width: 100%;
    min-height: 44px;
    padding-block: var(--space-3);
    color: var(--fg-muted);
    transition-property: background-color, color, transform;
    transition-duration: var(--duration);
  }

  .projects-rail button:hover {
    color: var(--fg);
    background: var(--selection);
  }

  .projects-rail button:active {
    transform: scale(0.96);
  }

  @media (prefers-reduced-motion: reduce) {
    .projects-rail button:active {
      transform: none;
    }
  }

  .projects-rail svg {
    width: 14px;
    height: 14px;
    flex: none;
  }

  .projects-rail span {
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .tree-pane {
    width: var(--tree-w);
  }

  .projects-pane :global(button),
  .projects-pane :global(input),
  .tree-pane :global(button),
  .resize {
    -webkit-app-region: no-drag;
  }

  .resize {
    width: var(--space-1);
    flex: none;
    cursor: col-resize;
    background: var(--border);
  }

  .resize:hover,
  .shell.resizing .resize {
    background: var(--accent);
  }

  .shell.resizing {
    cursor: col-resize;
    user-select: none;
  }

  .project-name,
  .hint {
    margin: 0;
    padding: var(--space-3);
    font-size: 0.8125rem;
    font-weight: 600;
  }

  .hint {
    font-weight: 400;
    color: var(--fg-muted);
  }

  .tags-page-host {
    display: flex;
  }
  .library-page,
  .tags-page-host {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  .library-page[hidden],
  .tags-page-host[hidden] {
    display: none;
  }

  main {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    overflow: hidden;
    background: var(--bg);
  }

  main > :global([role='tabpanel']) {
    flex: 1;
    min-height: 0;
  }

  .workspace {
    display: flex;
    flex: 1;
    min-height: 0;
    min-width: 0;
    flex-direction: column;
  }

  .workspace.split {
    flex-direction: row;
  }

  .workspace.split :global(.editor) {
    flex: none;
    width: var(--editor-w);
    min-width: 0;
  }

  .workspace.split :global(.pane) {
    flex: 1;
    min-width: 0;
  }

  .settings-loading {
    position: fixed;
    inset: 0;
    z-index: 200;
    display: grid;
    place-items: center;
    padding-top: var(--titlebar-h);
    background: var(--bg);
    color: var(--fg-muted);
  }

  .confirm {
    position: fixed;
    inset: 0;
    z-index: 30;
    display: grid;
    place-items: center;
    padding: var(--space-4);
    background: color-mix(in srgb, var(--fg) 20%, transparent);
  }

  .confirm-card {
    width: min(22rem, 100%);
    padding: var(--space-4);
    background: var(--bg-elev);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }

  .confirm-card p {
    margin: 0 0 var(--space-3);
  }

  .confirm-actions {
    display: flex;
    justify-content: end;
    gap: var(--space-2);
  }

  .confirm-actions button {
    padding: var(--space-1) var(--space-3);
    border-radius: var(--radius-sm);
    background: var(--bg);
    border: 1px solid var(--border);
  }

  .confirm-actions button:hover {
    background: var(--selection);
  }

  .danger {
    color: var(--accent);
  }

  .drop-overlay {
    position: absolute;
    inset: 0;
    z-index: 40;
    display: grid;
    place-items: center;
    background: color-mix(in srgb, var(--selection) 80%, transparent);
    border: 2px dashed var(--accent);
    color: var(--fg);
    font-weight: 600;
    pointer-events: none;
  }
</style>
