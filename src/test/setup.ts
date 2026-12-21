// Extends Vitest's `expect` with jest-dom matchers and auto-cleans the DOM between tests.
import '@testing-library/jest-dom/vitest'
import { beforeEach } from 'vitest'
import { clearSleeperCache } from '@/data/sleeperClient'

beforeEach(() => clearSleeperCache())

// jsdom has <dialog> but not its modal API: a minimal stand-in (as in ffu-web).
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.open) return
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
}
