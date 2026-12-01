// @vitest-environment happy-dom
import { flushSync, mount, unmount } from 'svelte'
import { expect, it, vi } from 'vitest'

import FindBar from './FindBar.svelte'

it('opens a modal search form and closes it before dismissing the component', async () => {
  const target = document.createElement('div')
  document.body.append(target)
  const onclose = vi.fn(() => expect(dialog.open).toBe(false))
  const instance = mount(FindBar, { target, props: { onclose } })
  const dialog = target.querySelector('dialog')!
  try {
    flushSync()
    expect(dialog.open).toBe(true)
    expect(dialog.getAttribute('aria-labelledby')).toBe('find-title')
    expect(document.activeElement).toBe(
      dialog.querySelector('input[type="search"]'),
    )
    expect(dialog.querySelector('form[role="search"]')).toBeTruthy()
    expect(dialog.textContent).toContain('Previous')
    expect(dialog.textContent).toContain('Next')
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    expect(onclose).toHaveBeenCalledOnce()
  } finally {
    await unmount(instance)
    target.remove()
  }
})
