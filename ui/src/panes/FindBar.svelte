<script lang="ts">
  import { onMount } from 'svelte'

  import { applyFindHits, clearFindHits } from '../lib/find'

  let {
    root = null,
    revision = '',
    onclose,
  }: {
    root?: HTMLElement | null
    revision?: string
    onclose: () => void
  } = $props()

  let query = $state('')
  let index = $state(0)
  let hits = $state<HTMLElement[]>([])
  let capped = $state(false)
  let inputEl = $state<HTMLInputElement | undefined>()

  let dialog: HTMLDialogElement

  onMount(() => {
    dialog.showModal()
    inputEl?.focus()
    const onKey = (event: KeyboardEvent) => {
      event.stopPropagation()
      if (
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== 'g'
      ) {
        return
      }
      event.preventDefault()
      step(event.shiftKey ? -1 : 1)
    }
    const popup = dialog
    popup.addEventListener('keydown', onKey)
    return () => {
      popup.removeEventListener('keydown', onKey)
      popup.close()
    }
  })

  $effect(() => {
    const host = root
    return () => {
      if (host) {
        clearFindHits(host)
      }
    }
  })

  $effect(() => {
    const needle = query
    const host = root
    void revision
    const frame = requestAnimationFrame(() => {
      paint(host, needle)
    })
    return () => cancelAnimationFrame(frame)
  })

  function close() {
    dialog.close()
    onclose()
  }

  function paint(host: HTMLElement | null, needle: string) {
    if (!host || !needle) {
      if (host) {
        clearFindHits(host)
      }
      hits = []
      capped = false
      index = 0
      return
    }
    const next = applyFindHits(host, needle)
    hits = next.marks
    capped = next.capped
    index = 0
    reveal(next.marks, 0)
  }

  function reveal(marks: HTMLElement[], next: number) {
    for (const mark of marks) {
      mark.classList.toggle('find-hit-current', false)
    }
    const current = marks[next]
    if (!current) {
      return
    }
    current.classList.add('find-hit-current')
    current.scrollIntoView({ block: 'center', inline: 'nearest' })
  }

  function step(delta: number) {
    if (hits.length === 0) {
      return
    }
    const next = (index + delta + hits.length) % hits.length
    index = next
    reveal(hits, next)
  }
</script>

<dialog
  bind:this={dialog}
  aria-labelledby="find-title"
  oncancel={(event) => {
    event.preventDefault()
    close()
  }}
>
  <form
    role="search"
    onsubmit={(event) => {
      event.preventDefault()
      step(1)
    }}
  >
    <label id="find-title" for="find-query">Find in document</label>
    <input
      id="find-query"
      bind:this={inputEl}
      bind:value={query}
      type="search"
      autocomplete="off"
      autocorrect="off"
      spellcheck="false"
      onkeydown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        } else if (event.key === 'Enter' && event.shiftKey) {
          event.preventDefault()
          step(-1)
        }
      }}
    />
    <div class="actions">
      <span role="status"
        >{query
          ? hits.length
            ? `${index + 1} of ${hits.length}${capped ? '+' : ''}`
            : 'No matches'
          : ''}</span
      >
      <button type="button" disabled={!hits.length} onclick={() => step(-1)}
        >Previous</button
      >
      <button type="submit" disabled={!hits.length}>Next</button>
      <button type="button" onclick={close}>Close</button>
    </div>
  </form>
</dialog>

<style>
  dialog {
    position: fixed;
    inset: calc(var(--titlebar-h) + var(--space-3)) 0 auto;
    margin: 0 auto;
    width: min(26rem, calc(100% - 2rem));
    box-sizing: border-box;
    padding: var(--space-4);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--bg-elev);
    color: var(--fg);
    font: inherit;
  }

  dialog::backdrop {
    background: color-mix(in srgb, var(--fg) 12%, transparent);
  }

  form {
    display: grid;
    gap: var(--space-3);
  }

  label {
    font-weight: 600;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  .actions span {
    margin-inline-end: auto;
  }

  input {
    width: 100%;
    box-sizing: border-box;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    background: var(--bg);
    color: var(--fg);
    font: inherit;
  }

  span {
    color: var(--fg-muted);
    font-size: 0.8125rem;
    white-space: nowrap;
  }

  button {
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    background: var(--bg);
    color: var(--fg);
  }

  :global(article mark.find-hit) {
    color: inherit;
    background: var(--selection);
    border-radius: 2px;
  }

  :global(article mark.find-hit-current) {
    background: color-mix(in srgb, var(--accent) 40%, var(--selection));
  }
</style>
