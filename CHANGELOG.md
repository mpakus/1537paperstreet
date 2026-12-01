# Changelog

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Security

- Updated the HTML sanitizer, URL parser, and cookie library to address
  RUSTSEC-2026-0533, RUSTSEC-2026-0592, and RUSTSEC-2026-0594.

## [0.16.0] - 2026-12-01

### Changed

- Find opens in a modal above the current document. Type to highlight matches,
  use Enter or Shift+Enter to move between them, and press Escape to close.

## [0.15.1] - 2026-12-01

### Fixed

- Fenced code blocks in Edit and Split use the same muted syntax palette as
  Preview, including Ruby keywords, class names, strings, numbers, and operators.

## [0.15.0] - 2026-12-01

### Added

- Edit and Split now highlight fenced Markdown code blocks by language.
  Change the fence label to switch syntax colors as you type.

## [0.14.2] - 2026-11-30

### Fixed

- Switching document tabs in Edit or Split shows Markdown quotes and inline
  code in their correct fonts from the first frame, even deep in a long note.

## [0.14.1] - 2026-11-30

### Security

- Updated the encryption dependency to use curve25519-dalek 5.1.0, which
  fixes RUSTSEC-2026-0620. Existing passphrase-encrypted notes remain compatible.

### Fixed

- Switching between open files restores the editor selection and visible text,
  including when two projects contain the same filename. Split also restores
  the preview position independently.
- Shift+Up and Shift+Down keep the selection anchored at the same text column
  across short and wrapped rows. Shift+Home and macOS Command+Shift+Left
  include leading indentation when selecting to the start of a row.

## [0.14.0] - 2026-11-23

### Added

- Edit YAML, JSON, and TOML with syntax highlighting, inline syntax diagnostics,
  and Format. YAML and TOML formatting preserves comments.
- Drop files from Finder, Explorer, or another app to open them in tabs. The app
  asks before adding a folder to Projects.

### Fixed

- Switching project folders keeps open tabs, view modes, and unsaved buffers.
  Tabs with the same relative path stay independent and reopen across projects
  when the app starts again.
- Closing a file with unsaved edits asks whether to save. Cancel or a failed
  save keeps the file and its edits open.

## [0.13.1] - 2026-11-07

### Fixed

- macOS release builds use the `macos-15` runner after GitHub retired
  `macos-14`, so the universal app and DMG are published again.
- Markdown parsing uses pulldown-cmark 0.13.6, which removes the quadratic
  wiki-link scan (RUSTSEC-2026-0433).

## [0.13.0] - 2026-11-07

### Added

- Opening a Markdown or PDF file from Finder, Explorer, or the file manager
  registers its folder and opens the file, including when the app is already
  running. The app is listed under Open With and does not replace the default
  editor.
- PDF files open in Preview from the tree, Open File…, a drop, or the file
  manager. On macOS each page is drawn in the reading pane. Editing a PDF is
  not available.

## [0.12.2] - 2026-10-29

### Changed

- Settings → Preview & Split now exposes line width with 80, 100 and 120
  character presets and a custom 40–120 value. Changes save immediately and
  apply to both reading modes; narrow panes still wrap to fit.

## [0.12.1] - 2026-10-29

### Fixed

- Opening the current note from Tags or Library preserves its unsaved editor
  buffer. Explicit Reload continues to use the existing discard safeguards.
- Tags inside underscore emphasis are recognized. Numeric/date hierarchies
  require closing hashes, including copied cloud labels (`#2026/06#`).

### Changed

- Tags Cloud coalesces pending filter changes and refreshes, and formats labels
  only for the displayed page to reduce work in large tag networks.

## [0.12.0] - 2026-10-29

### Added

- Tags Cloud connects saved Markdown notes across registered project folders
  using Bear-style `#tags`, `#nested/tags` and `#multiple words#`, alongside YAML
  tags. Focus on a tag, intersect related topics, filter by folder, and open the
  original note. Counts show document and folder connections; the cloud is paged
  and document results are virtualized. Tags remain editable in the normal editor.
- A bounded, local tag index refreshes on workspace activation, file/project
  changes and explicit Refresh, with visible partial-result notices. Encrypted
  notes and symlinks are excluded; no document bodies are cached or sent online.

### Security

- Updated the Markdown parser to fix exponential output from repeated wiki links
  with empty labels (RUSTSEC-2026-0414). The document graph rebuilds its link cache
  using the corrected parser.
- Removed the affected `crypto-bigint` dependency (RUSTSEC-2026-0387) by pinning
  age 0.11.5 for the existing passphrase-only format. Existing encrypted notes
  remain compatible; their format and save protections are unchanged.
- Updated Mermaid's DOMPurify sanitizer to 3.4.17 and test tooling to Happy DOM
  21.0.4 and Vitest 4.1.12, resolving the critical, high and moderate npm audit
  findings. Two low-severity build-configuration findings have no upstream fix.

## [0.11.0] - 2026-10-22

### Added

- Library workspace with portable YAML note templates for specifications,
  decisions, papers, literature reviews, investigations, experiments and more.
  Filter saved notes across registered projects with a virtualized document list.
- Named, ordered collections and context packs containing whole documents or
  heading sections. Preview source text and hashes, copy complete packs, or append
  them to the Assistant composer without starting or sending an agent request.
- Explicit review baselines and changed/unreviewed filters. Changed pack sources
  remain visible; missing files or headings block incomplete context. Copy and
  handoff recheck the preview. Atomic local metadata saves reject stale revisions.
- Library tab restoration and protection of unsaved selections when closing its
  tab. Encrypted notes and symlinks are excluded; Library makes no network request.

## [0.10.0] - 2026-10-20

### Added

- Explore saved Markdown and wiki links in the new Graph workspace: a local
  constellation with theme-colored stars, directional connections, pan/zoom,
  search, immediate neighborhoods, and opening notes from the map. A rebuildable
  embedded database reuses parsed links across launches. Encrypted notes are
  excluded; no document bodies are stored in the graph cache.

### Security

- Update Vite to 8.2.4 across the development and test tooling, fixing the
  editor-launch advisories GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, and
  GHSA-587h-7wmj-h5pm. The workspace override keeps every consumer on the
  patched version.

### Changed

- Download macOS, Linux, and Windows installers directly from the website,
  with the published version, release date, package format, and download size.
  Pages refreshes these details after a successful release workflow.
- Reject yanked Rust dependencies and unreviewed duplicate versions in CI.
  Required upstream duplicates have documented, exact-version exceptions.
- Put age encryption at the center of the README and website, with the Protect
  workflow, open-format compatibility, privacy boundaries, and Windows package
  status. Refresh highlights, Split editing, save behavior, and sanitizer copy.

### Fixed

- Update the ULID generator's transitive `chacha20` dependency from the yanked
  0.10.1 release to 0.10.2, which fixes its SSE2 backend on older x86 processors.
- Windows encrypted-note saves and Delete original read through the handle that
  owns the file lock, avoiding a self-inflicted lock error. Conflict checks also
  verify file identity before replacement; recovery and no-op saves stay intact.

## [0.9.0] - 2026-10-19

### Added

- Protect individual notes with standard age passphrase encryption (`.md.age`):
  create, unlock, edit, save, lock, convert existing Markdown, change passwords,
  and explicitly export a decrypted copy. Saved files use ciphertext-only atomic
  replacement and conflict checks; unchanged saves preserve the original bytes.
- Save / Discard / Cancel when closing a dirty encrypted note. Discard and dirty
  reload retain encrypted recovery copies; password changes retain the previous
  ciphertext under its old password. Protected text is excluded from content
  search and Mermaid caches. Cross-platform release validation is still pending.

### Security

- Update the Markdown sanitizer to ammonia 4.1.8, fixing RUSTSEC-2021-0157,
  RUSTSEC-2021-0158, and RUSTSEC-2026-0373. Regression tests cover escaped CSS
  URLs, mixed-case CSS URL functions, SVG animation tags, and safe marker colors.

### Fixed

- Encrypting an existing note keeps its complete filename and appends `.age`,
  opens the protected copy in Preview, then offers Keep original / Delete
  original. Deletion preserves an encrypted recovery copy and refuses changed
  files. Closing the last tab clears its tree selection so one click reopens it
  instead of starting Rename. Empty notes show an empty-note message; conversion
  never silently falls back to creating an empty note.

## [0.8.26] - 2026-10-08

### Added

- Select text in Preview or Split to highlight it with a preset color, an HTML
  hex value, or the native color picker. Click a highlight to recolor or remove
  it. Markers stay in Markdown and use normal Save and undo/redo.

### Fixed

- Preview reflects unsaved marker edits. A completed save does not discard edits
  made while it was running, and switching documents starts a separate editor
  undo history.
- A highlighted paragraph or list item uses one Markdown marker across source
  line breaks and inline formatting. Recoloring joins older fragmented markers.
- Edit mode keeps list text readable and paints the entire text selection,
  including the active line, using the current theme's selection color.

## [0.8.25] - 2026-10-07

### Fixed

- Split keeps preview chunk containers in place while typing, avoiding layout
  jumps in long documents. Live updates reveal the edited source line without
  moving text that is already visible; the debounce is now 120 ms.
- Choosing a contents heading in Split focuses the editor with the cursor at
  the beginning of the heading's source line. Reused headings receive fresh
  anchors when an earlier heading with the same slug changes.

## [0.8.24] - 2026-10-07

### Changed

- The guide, README, and website describe Split as it works now: the preview
  updates in place, and a contents heading scrolls the page and the source.

### Fixed

- Dependency audit: KaTeX 0.19.0 (Mermaid still asks for 0.16), source-map-js
  1.2.2, and postcss-selector-parser 7.1.6.

## [0.8.23] - 2026-10-07

### Added

- In Split, choosing a heading in the table of contents scrolls the editor to
  that heading as well as the preview.

### Fixed

- Split updates the preview as you type. The reading pane stays where it is
  instead of jumping when the editor changes.

## [0.8.22] - 2026-09-30

### Fixed

- Publishing a Windows release writes the changelog as UTF-8. An arrow in the
  notes, such as Settings → Show table of contents, is included.

### Changed

- The website lists reading, search, the file tree, and editing as they work
  now, including task checkboxes, the contents button, and the unsaved-file
  dot.

## [0.8.21] - 2026-09-30

### Added

- A file with unsaved editor changes shows a tiny red dot at the top-left of
  its icon in the tree. Saving the file removes the dot.
- Preview has a contents button that shows or hides the table of contents.
  Pressed in, the list is visible; raised, it is hidden. The choice is saved
  with Settings → Show table of contents.

## [0.8.20] - 2026-09-29

### Fixed

- Clicking a link to another file opens that tab without sending the document
  you were reading back to the top. A heading in the link opens that heading.
  A web address opens in the browser and leaves the reading pane where it was.
- Task lists in Preview show the checkbox and its label. A line written as
  `[ ] one` or `[x] two` renders the same way as `- [ ] one`. Split updates
  the preview from the editor, including text that is not saved yet. Checking
  an item still writes `[x]` or `[ ]` back into the file.

## [0.8.19] - 2026-09-28

### Fixed

- Opening a linked file keeps the reading pane where it was, and the document
  you left is still there when you return to its tab.
- Task items in Preview keep their checkbox when a blank line separates them.
  Clicking the item, not only the box, switches that line between `[ ]` and
  `[x]` in the file.

## [0.8.18] - 2026-09-28

### Added

- Tagged releases also publish a Linux `.deb` (x86_64) and a Windows NSIS
  installer. macOS stays the signed universal `.app` and DMG.
- Reveal and Open use Finder, Explorer, or the Linux file manager.

### Changed

- Linux and Windows use a normal window frame. The Dock setting stays on macOS.
- Check for Updates on Linux and Windows opens the release page. Installing
  over the running app stays macOS-only. PDF export stays macOS-only.

## [0.8.17] - 2026-09-25

### Added

- PNG, JPEG, GIF, WebP, SVG, BMP, ICO, AVIF, and TIFF files open in Preview.
  Edit and Split stay off, so the image is not overwritten as text.

## [0.8.16] - 2026-09-23

### Added

- Each code block and quote in Preview has a Copy button in its top-right
  corner.
- Search in files (toolbar icon, ⌘⇧F, or Search on a folder) finds text or a
  regular expression and opens the matching file. A plain query also
  fuzzy-matches paths.

## [0.8.15] - 2026-09-22

### Added

- Clicking a task checkbox in Preview switches that item between `[ ]` and
  `[x]` in the Markdown file.

## [0.8.14] - 2026-09-22

### Added

- The last open folder, document tabs, Dashboard, and Assistant come back
  when the app starts. Each document tab remembers its own Preview, Edit, or
  Split mode. A file or folder that is no longer on disk is skipped, and a
  note is added to Message history.

## [0.8.13] - 2026-09-22

### Changed

- A link to a source file (Ruby, JavaScript, Elixir, and other text files)
  opens that file in a new tab in the code editor, with syntax highlighting.

## [0.8.12] - 2026-09-21

### Fixed

- A link in a Markdown document opens that file in a new tab. The link can
  point at any project file, including one in a parent folder.

## [0.8.11] - 2026-09-17

### Added

- Refresh in the tree folder context menu reloads that folder (and expanded
  children) from disk.

### Changed

- Preview tables fill the reading column with even column widths. Long cell
  text still wraps.
- The Lint title-bar button and Edit menu item are removed.

## [0.8.10] - 2026-09-17

### Added

- Format and Lint on the title bar (and Edit menu). Format aligns Markdown
  tables and pretty-prints JSON. Lint reports mismatched table rows, unclosed
  fences, JSON parse errors, and the editor's source syntax errors.

### Fixed

- Preview tables wrap long cell text and scroll horizontally when they are
  wider than the reading column.
- Closing a tab no longer reinserts it at the end of the strip, so the first
  click closes it and the remaining tabs do not jump.

## [0.8.9] - 2026-09-17

### Fixed

- Renaming a file that is open in the editor keeps unsaved text. The tab
  follows the new path instead of reloading the on-disk copy.

## [0.8.8] - 2026-09-16

### Fixed

- Check for Updates can reach GitHub over HTTPS using the system TLS
  stack. Enabling ureq's `native-tls` feature is not enough; the agent now
  installs a `TlsConnector`.

## [0.8.7] - 2026-09-16

### Fixed

- Check for Updates no longer treats every GitHub failure as unreachable.
  Rate limits and HTTP errors are named, gzip JSON is accepted, and a
  `releases/latest` redirect is used when the API payload cannot be read.
- Opening message history clears the unread badge. The list itself stays.

### Changed

- The Mermaid diagram window also remembers its position (`window.diagram_x`,
  `diagram_y`) without a schema bump.
- A single click in the tree opens a preview tab that the next single-click
  file replaces. Double-click pins a permanent tab.

## [0.8.6] - 2026-09-16

### Changed

- The Mermaid diagram window remembers its size and zoom in `config.json`
  (`window.diagram_w`, `diagram_h`, `diagram_zoom`) without a schema bump.
  Trackpad and mouse-wheel zoom scale continuously instead of jumping a full
  1.25× step per tick.

## [0.8.5] - 2026-09-16

### Fixed

- Check for Updates no longer closes About before a status appears. When a
  newer macOS zip is available, the app installs it and restarts.

## [0.8.4] - 2026-09-16

### Changed

- A single click on a Markdown link to another file in the project opens that
  file (relative paths, `asset://` URLs, and in-project `file://` links).

## [0.8.3] - 2026-09-16

### Changed

- The Mermaid diagram window is draggable by its title, resizable from the
  edges, uses icon buttons (including Close), and zooms up to 3200%.

## [0.8.2] - 2026-09-15

### Added

- Check for Updates downloads the GitHub macOS zip, verifies its SHA-256 and
  Developer ID signature, replaces the running app, and asks you to restart.
  Settings can turn off the launch check. Open Download remains if the release
  has no installable zip.

## [0.8.1] - 2026-09-15

### Changed

- A single click expands a folder; a double click still opens a file.
- Dot-prefixed folders such as `.docs` and `.git` are always listed. Hidden
  files stay behind Settings → Show hidden files.

## [0.8.0] - 2026-09-12

### Added

- Tree opens any UTF-8 file. Preview and Edit highlight JavaScript,
  TypeScript, Ruby, Elixir, Go, Rust, C#, Java, and PHP (and other languages
  when a grammar exists); otherwise the file edits as plain text.
  JavaScript, TypeScript, Go, Rust, Java, and PHP underline syntax errors.
  JSON shows parse errors. Markdown formatting stays on Markdown. Binary and
  files larger than 8 MB remain source-only.
- Double-click opens a file in a tab; a single click selects it. ⌘W closes
  the active tab only; ⌘⇧W hides the window. The active tab is marked with
  an accent underline.
- Settings → File formats lists JavaScript, TypeScript, Ruby, Elixir, Go,
  Rust, C#, Java, and PHP.

## [0.7.6] - 2026-09-10

### Added

- Tree context menu: Copy name (basename) and Copy path (absolute path).
- `bin/test.dev` runs the local development app; `bin/build` compiles a
  host, Apple Silicon, Intel, or universal macOS bundle.
- Tree drag shows a stacked file ghost that eases into the destination folder.

### Fixed

- Dragging selected files onto a folder in the tree moves them there
  (hold ⌥ to copy). Dropping onto a file targets that file's folder.

## [0.7.5] - 2026-09-06

### Added

- Message history button in the bottom-left corner. Toasts dismiss with × or
  after eight seconds; recent errors stay in the list.

### Fixed

- Preview, Edit, Split, Save, Export, Board, and AI sit in the overlay title
  bar next to the traffic lights. The in-window document title is gone.
- Invalid Mermaid diagrams no longer paint a floating overlay. The error stays
  under the block and in the toast.

## [0.7.4] - 2026-08-31

### Added

- Animated working indicator next to Stop while the Assistant is busy.
- Assistant History can delete one prompt or clear every stored prompt.

### Changed

- Removed the Assistant button from the window title bar.
- User guide, README, and AGENTS.md match Assistant chrome, Codex spawn, and
  prompt-history delete.

### Fixed

- Assistant transcript fills leftover height; a drag handle resizes the prompt
  without stretching New chat / Send.
- Find (⌘F) highlights every match in the preview as you type; ⌘G / ⌘⇧G step
  through them.
- Ctrl+Enter and ⌘Enter send the Assistant prompt.
- Codex chats through `codex app-server` instead of the removed `acp`
  subcommand. ACP handshake errors still include why a process quit.
- Codex `thread/start` uses kebab-case `sandbox` and `approvalPolicy` values
  (`workspace-write`, `on-request`) expected by Codex CLI 0.146.
- Shift+Enter sends the Assistant prompt.

## [0.7.3] - 2026-08-29

### Added

- Board and AI buttons next to Save / Export open the Dashboard and Assistant.

## [0.7.2] - 2026-08-24

### Fixed

- Synchronized the app, Rust workspace, and npm package versions so builds and
  About report 0.7.2.

## [0.7.1] - 2026-08-24

### Changed

- Reworked the README around the product's local-first workflow, practical
  features, and privacy model.

## [0.7.0] - 2026-08-24

### Added

- Settings → External Agents and the Assistant **tab** (⌘⌥A) talk to local ACP
  CLIs (OpenCode, Claude, Codex on PATH, or a custom command). The Dashboard
  tab shows local library and agent counts. The app does not call a model API
  or the ACP Registry.

### Fixed

- Dashboard and Assistant are optional workspace tabs: they appear when opened
  and can be closed like document tabs instead of remaining pinned.
- Dashboard renders repeated metric and row labels without duplicate-key
  errors.

## [0.6.0] - 2026-08-21

### Added

- Opening a file that another program saved shows a dialog to reload it in
  Preview or Edit. Reloading discards unsaved edits only after you confirm.
- Drag a file from the tree onto another project in the list to move it.
  Hold ⌥ to copy.

### Fixed

- Dragging a tree file onto a project no longer shows the Finder drop overlay
  or re-opens the same file. The drop is applied to the project under the
  pointer.

## [0.5.0] - 2026-08-20

### Added

- Edit and Split load CodeMirror on first use and highlight Markdown source:
  markup marks fade to `--ed-syntax`, headings stay bold, links use the
  accent, and fenced/inline code uses the monospace font.

### Changed

- Preview code highlighting mixes token colors into the body text so fenced
  blocks stay readable. Paper Light/Dark highlight tokens are quieter.
- macOS tag releases now require Developer ID credentials, hardened-runtime
  signing, Apple notarization, stapled tickets, and Gatekeeper checks for both
  the universal app and DMG. The workflow refuses to publish unsigned builds.

## [0.3.0] - 2026-08-19

### Added

- File → Check for Updates… (same item in the application menu) asks GitHub
  Releases without downloading an installer. About has Check for Updates and
  Open Download when a newer version exists. Signed in-place install is still
  T-155.
- Open Folder…, File → Open Folder… / Open File…, and dropping a folder onto
  the window add that folder to Projects (the same path is not listed twice).

### Changed

- README, CONTRIBUTING, CHANGELOG, and the user guide are English. README
  leads with product information and three screenshots, then developer setup.

### Fixed

- After Open Folder… the Projects list reloads so the new folder appears
  without restarting the app.

## [0.2.1] - 2026-08-19

### Fixed

- The Projects list no longer highlights the first row while another project
  is open: only the active project is selected; keyboard focus shows when you
  move with the arrow keys.
- In Split the editor column follows the divider; width is stored as
  `window.editor_w`. Fractional pixels are rounded; the cap is workspace width
  minus preview.

## [0.2.0] - 2026-08-19

### Added

- Preview understands more GitHub Flavored Markdown: task lists, alerts
  (`> [!NOTE]`), definition lists, YAML front matter, and wiki links
  `[[Note]]` / `[[Note|label]]`. Fenced blocks (Rust, Python, Ruby, Elixir,
  YAML, JS/TS, and others) are highlighted with `syntect`. The editor has Task
  and Wiki buttons.
- Top-right of the preview — Full size: reading fills the window (under the
  title bar); click again or Escape to return.
- GitHub Actions on a `v*` tag builds one universal `.app`/DMG (Apple Silicon
  - Intel via `lipo`, macOS 12.0+) and publishes a GitHub Release. Developer
    ID signing and notarization are still ahead.

## [0.1.0] - 2026-08-19

### Fixed

- Mermaid diagrams draw in the preview: source is read from
  `template.content` (`textContent` on `<template>` is empty in WKWebView); a
  cache miss no longer leaves a gray rectangle.
- Dock icon comes from `icon.png`, not the letter P from the Tauri scaffold.
  macOS dev uses `icons/icon.icns` / `icons/icon.png` generated from the
  root `icon.png`.
- Settings open over the window (File → Settings…, ⌘,). The page no longer
  hides behind panes or crashes on `structuredClone` of a `$state` proxy.
- Settings: keep or hide the Dock icon after the window is hidden
  (`window.show_in_dock`); preview/Split font, size, and colors
  (`viewer.preview_*`) are written to `config.json`.
- Export and ⌘⌥E save the open document as PDF through the native Save
  dialog.
- The window is draggable from the top strip again: opaque overlay title bar
  with `data-tauri-drag-region` and `startDragging`.
- Window title: `1537paperstreet - {path of the open file}`.
- Image in the editor bar inserts `![]()`.
- The tree no longer shows “This folder is empty” for a folder that has
  files: IPC commands take snake_case arguments as in PLAN § 3.3 (Tauri 2
  expects camelCase by default).
- A transparent window no longer prints Tauri’s `macos-private-api` warning:
  `app.macOSPrivateApi` and the matching Cargo feature are on; vibrancy
  failures go to `logs/app.log`.

### Added

- In Preview / Split: small A− / A+ change reading size; − / % / + zoom the
  preview (50–200 %).
- App icon is `icon.png`; File and the application menu have About with the
  logo, version, “Made in Austin ✩ Texas”, and a link to aomega.co.
- macOS menu-bar icon (`icon-system.png`): closing the window hides it, the
  process stays; click the icon to show the window, Quit in that menu exits.

- Table of contents column is resizable; `window.toc_w` is stored in config.
- Document bar: Preview / Edit / Split, Save, Export, and Settings; themes in
  Settings are chosen from a palette and apply immediately. Open documents
  stay in tabs. A new folder immediately offers a name; clicking a selected
  name again renames. Drag in the tree highlights the destination folder and
  expands it on hover.
- Editor (⌘E) and Split (⌘⇧E): source in a text field, save through
  `doc_save`.
- `docio::read_doc` reports `trailingNewline` and returns text with LF;
  `write_doc` restores BOM, EOL, and a trailing newline atomically, skips the
  write when bytes match, and returns a conflict when `base_hash` diverges.
- Drop from Finder onto the window registers a folder or opens a Markdown
  file; Open Folder… / Open File… remain in the sidebar and the File menu.
- User guide (mdBook in `docs/src/`) for the reader: install, projects,
  files, Mermaid, themes, shortcuts, privacy; stubs for editor, history, and
  export. Manual smoke test: `docs/release-checklist.md`.
- Doctests for the public API (`resolve`, `read_doc`, `render`, Mermaid
  cache); CI rejects `cargo doc` warnings.
- Coverage gates in CI: `ps-core` / `ps-render` ≥ 85 %, `ps-app` ≥ 60 %
  (excluding thin IPC wrappers), `docio` ≥ 95 %, UI helpers `tree.ts` /
  `text.ts` ≥ 70 %.
- Initial Cargo workspace and Tauri/Svelte app shell.
- TypeScript types for IPC structs are generated from `ps-core` (`ts-rs`)
  into `ui/src/lib/generated/core.ts`; CI rejects uncommitted drift.
- IPC `config_*` and `projects_*` — thin wrappers over `ps-core`; config and
  project registry writes go through `spawn_blocking`.
- IPC `tree_read_dir` and `fs_*` — thin wrappers over `tree` and `fsops`;
  every path goes through `fsops::resolve`, writes through `spawn_blocking`.
- IPC `doc_open` and `doc_source`: the first HTML chunk returns synchronously,
  the rest as `doc://chunk` / `doc://done`; reads go through `docio` (BOM,
  EOL, UTF-8, 8 MB cap).
- IPC `open_dropped_paths`: a folder is registered as a project (dropping the
  same folder again reuses the record); `.md` opens inside a containing
  project or the parent folder.
- Left file tree with lazy expand and virtualization; dropping a Markdown
  file or folder onto the window opens a project.
- File → Open File… / Open Folder… via the native dialog; expanded tree
  nodes persist in `ui-state.json`; the tree width is adjustable, ⌘2 hides
  the pane.
- Tree context menu: New File, New Folder, Rename, Duplicate, Reveal in
  Finder, Open in External Editor, Move to Trash. The same actions are in
  File and Go; new files are created in the selected folder.
- Preview shows a TOC from `DocumentMeta.toc` and a banner if the file is
  read-only.
- Context menu Copy to… / Move to… and drag in the tree (⌥ copies); on a
  name clash — Replace / Keep Both / Skip. Drop from Finder into a tree
  folder copies into the project; ⇧/⌘ select several nodes for group
  operations.
- Preview images get `width`/`height` from the file header so layout does not
  jump on lazy load.
- Live tree from `fs://changed`, quick-open (⌘P), find in the document (⌘F),
  Settings (⌘,), `asset://` only from project roots, `.md` links open in the
  viewer, http(s) in the browser.
- Overlay title bar and vibrancy sidebar on macOS; a second launch focuses
  the existing window; logs go to `~/.1537paperstreet/logs/` with rotation.
- 12 built-in themes plus user JSON from `~/.1537paperstreet/themes/`;
  switching is one `data-theme` attribute and follows the system appearance.
- Three panes (projects / tree / preview) with stored widths and ⌘1 / ⌘2;
  virtualized project list, search highlight, ⌘⇧P, relocate an unavailable
  project without touching files on disk.
- Lazy Mermaid (dynamic import, IntersectionObserver, SVG cache) and KaTeX;
  Copy on code blocks; click a diagram to zoom.
- Native macOS menu with every PLAN § 11.3 shortcut; custom commands go to
  the UI as `menu://action`; font size is written to config.
- `AppState` opens config and the project registry at launch; the window
  restores size and position without a visible flash.
- Versioned atomic JSON store with migrations, backups, and preservation of
  corrupt files.
- App config with defaults and typography range checks.
- Project registry with ULID, safe record removal, and lazy folder
  availability checks.
- Incremental fuzzy search of projects by name and path.
- Safe project path resolution with NFC normalization and protection against
  escape via absolute paths, `..`, and symlinks.
- Folder and empty-file creation, atomic rename, and safe free-name
  suggestions on clash.
- Recursive copy with progress for large files, Replace/Keep Both/Skip,
  snapshot before replace, and rollback on error.
- Batch move: atomic `rename` on the same volume and staged copy/delete with
  source restore on cross-volume failure; concurrently created destination
  files stay in recovery staging and are not deleted.
- Move to the system Trash and a separate permanent delete; both require
  successful `pre_trash` snapshots for the whole batch first.
- Lazy one-level tree read with a hidden-file filter, directories first, and
  natural sort; 50,000 files average 37.9 ms.
- Project watch via FSEvents with 150 ms debounce, path coalescing, and
  overflow recovery limited to expanded nodes.
- Base Markdown renderer with tables, footnotes, strikethrough, task lists,
  smart punctuation, heading attributes, and math.
- Fenced blocks of known languages highlighted through `syntect` with the
  pure-Rust `regex-fancy` backend and classed `syntax-*` output, no inline
  styles.
- Unique heading slug ids and a TOC in source order.
- Mermaid fences become safe templates with a BLAKE3 of the source for lazy
  render and cache.
- Relative links and images become project `asset://` URLs; escape via `..`
  or symlinks is rejected in Rust.
- Raw HTML is sanitized by default; `javascript:` and `data:` links are
  blocked; bypass is an explicit option only.
- Top-level Markdown blocks are grouped near 64 KiB with
  `content-visibility: auto`, without splitting one oversized block.
- Each top-level block is tied to an exact source byte range, line number,
  and BLAKE3 hash for synced scroll and future incremental render.
- Two-level LRU cache of finished HTML: up to 16 documents / 64 MiB in
  memory and 200 MiB on disk with atomic writes and pruning of old entries.
- Snapshot corpus of the full Markdown pipeline: CommonMark/GFM, Mermaid,
  math, unsafe and broken input, Unicode/RTL, and a generated 5 MiB document.
- Criterion benches for Markdown from 10 KiB–5 MiB; quadratic suffix search
  for colliding heading ids was removed.
- `cargo-fuzz` target for the full Markdown pipeline; control characters are
  normalized without shifting byte offsets; a parser crash is pinned with a
  minimized regression test.
- ADR-001…ADR-007 and the mdBook user-guide skeleton.

[Unreleased]: https://github.com/mpakus/1537paperstreet/compare/v0.16.0...HEAD
[0.16.0]: https://github.com/mpakus/1537paperstreet/compare/v0.15.1...v0.16.0
[0.15.1]: https://github.com/mpakus/1537paperstreet/compare/v0.15.0...v0.15.1
[0.15.0]: https://github.com/mpakus/1537paperstreet/compare/v0.14.2...v0.15.0
[0.13.1]: https://github.com/mpakus/1537paperstreet/compare/v0.13.0...v0.13.1
[0.13.0]: https://github.com/mpakus/1537paperstreet/compare/v0.12.2...v0.13.0
[0.12.2]: https://github.com/mpakus/1537paperstreet/compare/v0.12.1...v0.12.2
[0.12.1]: https://github.com/mpakus/1537paperstreet/compare/v0.11.0...v0.12.1
[0.12.0]: https://github.com/mpakus/1537paperstreet/compare/v0.11.0...c7263ebf03f6b24edb4f64dbd4682fe6e898b650
[0.11.0]: https://github.com/mpakus/1537paperstreet/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/mpakus/1537paperstreet/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/mpakus/1537paperstreet/compare/v0.8.26...v0.9.0
[0.8.26]: https://github.com/mpakus/1537paperstreet/compare/v0.8.25...v0.8.26
[0.8.25]: https://github.com/mpakus/1537paperstreet/compare/v0.8.24...v0.8.25
[0.8.24]: https://github.com/mpakus/1537paperstreet/compare/v0.8.23...v0.8.24
[0.8.23]: https://github.com/mpakus/1537paperstreet/compare/v0.8.22...v0.8.23
[0.8.22]: https://github.com/mpakus/1537paperstreet/compare/v0.8.21...v0.8.22
[0.8.21]: https://github.com/mpakus/1537paperstreet/compare/v0.8.20...v0.8.21
[0.8.20]: https://github.com/mpakus/1537paperstreet/compare/v0.8.19...v0.8.20
[0.8.19]: https://github.com/mpakus/1537paperstreet/compare/v0.8.18...v0.8.19
[0.8.18]: https://github.com/mpakus/1537paperstreet/compare/v0.8.17...v0.8.18
[0.8.17]: https://github.com/mpakus/1537paperstreet/compare/v0.8.16...v0.8.17
[0.8.16]: https://github.com/mpakus/1537paperstreet/compare/v0.8.15...v0.8.16
[0.8.15]: https://github.com/mpakus/1537paperstreet/compare/v0.8.14...v0.8.15
[0.8.14]: https://github.com/mpakus/1537paperstreet/compare/v0.8.13...v0.8.14
[0.8.13]: https://github.com/mpakus/1537paperstreet/compare/v0.8.12...v0.8.13
[0.8.12]: https://github.com/mpakus/1537paperstreet/compare/v0.8.11...v0.8.12
[0.8.11]: https://github.com/mpakus/1537paperstreet/compare/v0.8.10...v0.8.11
[0.8.10]: https://github.com/mpakus/1537paperstreet/compare/v0.8.9...v0.8.10
[0.8.9]: https://github.com/mpakus/1537paperstreet/compare/v0.8.8...v0.8.9
[0.8.8]: https://github.com/mpakus/1537paperstreet/compare/v0.8.7...v0.8.8
[0.8.7]: https://github.com/mpakus/1537paperstreet/compare/v0.8.6...v0.8.7
[0.8.6]: https://github.com/mpakus/1537paperstreet/compare/v0.8.5...v0.8.6
[0.8.5]: https://github.com/mpakus/1537paperstreet/compare/v0.8.4...v0.8.5
[0.8.4]: https://github.com/mpakus/1537paperstreet/compare/v0.8.3...v0.8.4
[0.8.3]: https://github.com/mpakus/1537paperstreet/compare/v0.8.2...v0.8.3
[0.8.2]: https://github.com/mpakus/1537paperstreet/compare/v0.8.1...v0.8.2
[0.8.1]: https://github.com/mpakus/1537paperstreet/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/mpakus/1537paperstreet/compare/v0.7.6...v0.8.0
[0.7.6]: https://github.com/mpakus/1537paperstreet/compare/v0.7.5...v0.7.6
[0.7.5]: https://github.com/mpakus/1537paperstreet/compare/v0.7.4...v0.7.5
[0.7.4]: https://github.com/mpakus/1537paperstreet/compare/v0.7.3...v0.7.4
[0.7.3]: https://github.com/mpakus/1537paperstreet/compare/v0.7.2...v0.7.3
[0.7.2]: https://github.com/mpakus/1537paperstreet/compare/v0.7.1...v0.7.2
[0.7.1]: https://github.com/mpakus/1537paperstreet/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/mpakus/1537paperstreet/releases/tag/v0.7.0
[0.6.0]: https://github.com/mpakus/1537paperstreet/releases/tag/v0.6.0
[0.5.0]: https://github.com/mpakus/1537paperstreet/releases/tag/v0.5.0
[0.3.0]: https://github.com/mpakus/1537paperstreet/releases/tag/v0.3.0
[0.2.1]: https://github.com/mpakus/1537paperstreet/releases/tag/v0.2.1
[0.2.0]: https://github.com/mpakus/1537paperstreet/releases/tag/v0.2.0
[0.1.0]: https://github.com/mpakus/1537paperstreet/releases/tag/v0.1.0
