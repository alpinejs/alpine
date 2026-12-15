// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Alpine from '../../packages/alpinejs/src/index.js'
import focus from '../../packages/focus/src/index.js'

let focusInstalled = false

function isElementVisible(el) {
    let elStyle = window.getComputedStyle(el)

    if (elStyle.visibility === 'hidden' || elStyle.visibility === 'collapse') {
        return false
    }

    let current = el

    while (current && current !== document.documentElement) {
        let style = current === el ? elStyle : window.getComputedStyle(current)

        if (style.display === 'none' || style.contentVisibility === 'hidden') {
            return false
        }

        current = current.parentElement || (current.parentNode && current.parentNode.nodeType === 11 ? current.parentNode.host : null)
    }

    return true
}

describe('@alpinejs/focus x-trap with x-show', () => {
    let originalGetClientRectsDescriptor
    let originalFocusDescriptor
    let originalFocus
    let originalVisibilityState
    let rafQueue = []
    let nextRafId = 1

    beforeEach(() => {
        if (! focusInstalled) {
            Alpine.plugin(focus)
            Alpine.start()
            focusInstalled = true
        }

        document.body.innerHTML = ''
        rafQueue = []
        nextRafId = 1

        originalVisibilityState = Object.getOwnPropertyDescriptor(document, 'visibilityState')
        Object.defineProperty(document, 'visibilityState', {
            configurable: true,
            value: 'visible',
        })

        // Simulate browser layout/focusability for display:none, visibility:hidden, and content-visibility:hidden in jsdom.
        originalGetClientRectsDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'getClientRects')
        Object.defineProperty(HTMLElement.prototype, 'getClientRects', {
            configurable: true,
            writable: true,
            value: function () {
                if (! this.isConnected || ! isElementVisible(this)) {
                    return []
                }

                return [{ width: 10, height: 10, top: 0, left: 0, right: 10, bottom: 10 }]
            },
        })

        originalFocusDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'focus')
        originalFocus = HTMLElement.prototype.focus
        Object.defineProperty(HTMLElement.prototype, 'focus', {
            configurable: true,
            writable: true,
            value: function (...args) {
                if (! this.isConnected || ! isElementVisible(this)) {
                    return
                }

                return originalFocus.apply(this, args)
            },
        })

        vi.useFakeTimers()

        vi.stubGlobal('requestAnimationFrame', (cb) => {
            let id = nextRafId++
            rafQueue.push({ id, cb })
            return id
        })

        vi.stubGlobal('cancelAnimationFrame', (id) => {
            rafQueue = rafQueue.filter((entry) => entry.id !== id)
        })
    })

    afterEach(() => {
        Alpine.destroyTree(document.body)
        document.body.innerHTML = ''
        vi.useRealTimers()
        vi.unstubAllGlobals()

        if (originalGetClientRectsDescriptor) {
            Object.defineProperty(HTMLElement.prototype, 'getClientRects', originalGetClientRectsDescriptor)
        } else {
            delete HTMLElement.prototype.getClientRects
        }

        if (originalFocusDescriptor) {
            Object.defineProperty(HTMLElement.prototype, 'focus', originalFocusDescriptor)
        } else {
            delete HTMLElement.prototype.focus
        }

        if (originalVisibilityState) {
            Object.defineProperty(document, 'visibilityState', originalVisibilityState)
        } else {
            delete document.visibilityState
        }
    })

    function flushAnimationFrame() {
        let pending = rafQueue.splice(0, rafQueue.length)
        pending.forEach(({ cb }) => cb(performance.now()))
    }

    async function flushMicrotasks() {
        for (let i = 0; i < 5; i++) {
            await Promise.resolve()
        }
    }

    async function flushPostActivation() {
        await flushMicrotasks()
        vi.advanceTimersByTime(0)
        await flushMicrotasks()
        vi.advanceTimersByTime(0)
        await flushMicrotasks()
    }

    it('waits until x-show unhides the element before activating x-trap when the frame takes longer than 15ms', async () => {
        document.body.innerHTML = `
            <div x-data="{ open: false }">
                <button id="open-btn" @click="open = true">Open</button>
                <div id="dialog" x-show="open" x-trap.inert="open">
                    <button id="inside-btn" @click="open = false">Close</button>
                </div>
            </div>
        `

        Alpine.initTree(document.body)
        await flushMicrotasks()

        let openBtn = document.getElementById('open-btn')
        let insideBtn = document.getElementById('inside-btn')

        openBtn.focus()
        expect(document.activeElement).toBe(openBtn)

        openBtn.click()
        await flushMicrotasks()

        // Simulate a 60Hz+ or slow frame where >15ms elapses before the next animation frame runs.
        vi.advanceTimersByTime(25)
        await flushPostActivation()

        // Must not activate prematurely before x-show reveals the dialog.
        expect(document.activeElement).toBe(openBtn)
        expect(openBtn.getAttribute('aria-hidden')).toBeNull()

        // Flush the animation frame so x-show unhides the dialog and x-trap activates.
        flushAnimationFrame()
        await flushPostActivation()

        expect(document.activeElement).toBe(insideBtn)
        expect(openBtn.getAttribute('aria-hidden')).toBe('true')
    })

    it('waits for visibility even when x-trap is declared before x-show', async () => {
        document.body.innerHTML = `
            <div x-data="{ open: false }">
                <button id="open-btn" @click="open = true">Open</button>
                <div id="dialog" x-trap.inert="open" x-show="open">
                    <button id="inside-btn" @click="open = false">Close</button>
                </div>
            </div>
        `

        Alpine.initTree(document.body)
        await flushMicrotasks()

        let openBtn = document.getElementById('open-btn')
        let insideBtn = document.getElementById('inside-btn')

        openBtn.focus()
        openBtn.click()
        await flushMicrotasks()

        vi.advanceTimersByTime(25)
        await flushPostActivation()

        expect(document.activeElement).toBe(openBtn)
        expect(openBtn.getAttribute('aria-hidden')).toBeNull()

        flushAnimationFrame()
        await flushPostActivation()

        expect(document.activeElement).toBe(insideBtn)
        expect(openBtn.getAttribute('aria-hidden')).toBe('true')
    })

    it('waits for an ancestor x-show to unhide before activating x-trap', async () => {
        document.body.innerHTML = `
            <div x-data="{ open: false }">
                <button id="open-btn" @click="open = true">Open</button>
                <div x-show="open">
                    <div id="dialog" x-trap.inert="open">
                        <button id="inside-btn" @click="open = false">Close</button>
                    </div>
                </div>
            </div>
        `

        Alpine.initTree(document.body)
        await flushMicrotasks()

        let openBtn = document.getElementById('open-btn')
        let insideBtn = document.getElementById('inside-btn')

        openBtn.focus()
        openBtn.click()
        await flushMicrotasks()

        vi.advanceTimersByTime(25)
        await flushPostActivation()

        expect(document.activeElement).toBe(openBtn)
        expect(openBtn.getAttribute('aria-hidden')).toBeNull()

        flushAnimationFrame()
        await flushPostActivation()

        expect(document.activeElement).toBe(insideBtn)
        expect(openBtn.getAttribute('aria-hidden')).toBe('true')
    })

    it('retries across multiple frames until a hidden element becomes visible', async () => {
        document.body.innerHTML = `
            <div x-data="{ open: false }">
                <button id="open-btn" @click="open = true">Open</button>
                <div id="dialog" style="visibility: hidden" x-trap.inert="open">
                    <button id="inside-btn">Close</button>
                </div>
            </div>
        `

        Alpine.initTree(document.body)
        await flushMicrotasks()

        let openBtn = document.getElementById('open-btn')
        let dialog = document.getElementById('dialog')
        let insideBtn = document.getElementById('inside-btn')

        openBtn.focus()
        openBtn.click()
        await flushMicrotasks()

        // Frame 1 and Frame 2: dialog is still visibility:hidden, so trap waits.
        flushAnimationFrame()
        await flushPostActivation()
        expect(document.activeElement).toBe(openBtn)
        expect(openBtn.getAttribute('aria-hidden')).toBeNull()
        expect(rafQueue.length).toBe(1)

        flushAnimationFrame()
        await flushPostActivation()
        expect(document.activeElement).toBe(openBtn)
        expect(openBtn.getAttribute('aria-hidden')).toBeNull()
        expect(rafQueue.length).toBe(1)

        // Reveal on Frame 3: trap activates and focuses insideBtn.
        dialog.style.visibility = 'visible'
        flushAnimationFrame()
        await flushPostActivation()

        expect(document.activeElement).toBe(insideBtn)
        expect(openBtn.getAttribute('aria-hidden')).toBe('true')
        expect(rafQueue.length).toBe(0)
    })

    it('does not delay activation when a visibility:visible trap is inside a visibility:hidden ancestor', async () => {
        document.body.innerHTML = `
            <div x-data="{ open: false }">
                <button id="open-btn" @click="open = true">Open</button>
                <div style="visibility: hidden">
                    <div id="dialog" style="visibility: visible" x-trap.inert="open">
                        <button id="inside-btn">Close</button>
                    </div>
                </div>
            </div>
        `

        Alpine.initTree(document.body)
        await flushMicrotasks()

        let openBtn = document.getElementById('open-btn')
        let insideBtn = document.getElementById('inside-btn')

        openBtn.focus()
        openBtn.click()
        await flushMicrotasks()

        // Should activate immediately on the very first frame without retrying.
        flushAnimationFrame()
        await flushPostActivation()

        expect(document.activeElement).toBe(insideBtn)
        expect(rafQueue.length).toBe(0)
    })

    it('checks shadow host visibility when x-trap is inside a shadow root', async () => {
        let host = document.createElement('div')
        host.style.display = 'none'
        document.body.appendChild(host)

        let shadow = host.attachShadow({ mode: 'open' })
        shadow.innerHTML = `
            <div x-data="{ open: false }">
                <button id="open-btn" @click="open = true">Open</button>
                <div id="dialog" x-trap="open">
                    <button id="inside-btn">Close</button>
                </div>
            </div>
        `

        Alpine.initTree(shadow.firstElementChild)
        await flushMicrotasks()

        let openBtn = shadow.getElementById('open-btn')
        let insideBtn = shadow.getElementById('inside-btn')

        openBtn.click()
        await flushMicrotasks()

        // Host is display:none on Frame 1 -> trap retries instead of activating prematurely.
        flushAnimationFrame()
        await flushPostActivation()
        expect(shadow.activeElement).not.toBe(insideBtn)
        expect(rafQueue.length).toBe(1)

        // Unhide shadow host -> Frame 2 activates trap.
        host.style.display = 'block'
        flushAnimationFrame()
        await flushPostActivation()

        expect(shadow.activeElement).toBe(insideBtn)
        expect(rafQueue.length).toBe(0)

        Alpine.destroyTree(shadow.firstElementChild)
    })

    it('cancels pending activation if x-trap is closed or removed before becoming visible', async () => {
        document.body.innerHTML = `
            <div x-data="{ open: false }">
                <button id="open-btn" @click="open = true">Open</button>
                <button id="close-outside" @click="open = false">Cancel</button>
                <div id="dialog" x-show="open" x-trap.inert="open">
                    <button id="inside-btn">Close</button>
                </div>
            </div>
        `

        Alpine.initTree(document.body)
        await flushMicrotasks()

        let openBtn = document.getElementById('open-btn')
        let closeOutside = document.getElementById('close-outside')

        openBtn.focus()
        openBtn.click()
        await flushMicrotasks()

        // Close before the animation frame runs.
        closeOutside.click()
        await flushMicrotasks()

        vi.advanceTimersByTime(50)
        flushAnimationFrame()
        await flushPostActivation()

        expect(openBtn.getAttribute('aria-hidden')).toBeNull()
        expect(document.activeElement).not.toBe(document.getElementById('inside-btn'))

        // Re-open and destroy tree while activation is pending.
        openBtn.click()
        await flushMicrotasks()

        Alpine.destroyTree(document.body)
        flushAnimationFrame()
        await flushPostActivation()

        expect(openBtn.getAttribute('aria-hidden')).toBeNull()
    })

    it('activates x-trap with x-show when the document is hidden', async () => {
        Object.defineProperty(document, 'visibilityState', {
            configurable: true,
            value: 'hidden',
        })

        document.body.innerHTML = `
            <div x-data="{ open: false }">
                <button id="open-btn" @click="open = true">Open</button>
                <div id="dialog" x-show="open" x-trap.inert="open">
                    <button id="inside-btn" @click="open = false">Close</button>
                </div>
            </div>
        `

        Alpine.initTree(document.body)
        await flushMicrotasks()

        let openBtn = document.getElementById('open-btn')
        let insideBtn = document.getElementById('inside-btn')

        openBtn.focus()
        openBtn.click()
        await flushMicrotasks()

        vi.advanceTimersByTime(25)
        await flushPostActivation()

        expect(document.activeElement).toBe(insideBtn)
        expect(openBtn.getAttribute('aria-hidden')).toBe('true')
    })

    it('stops retrying after exactly maxAttempts frames if the element stays hidden', async () => {
        document.body.innerHTML = `
            <div x-data="{ open: false }">
                <button id="open-btn" @click="open = true">Open</button>
                <div id="dialog" style="display: none" x-trap="open">
                    <button id="inside-btn">Close</button>
                </div>
            </div>
        `

        Alpine.initTree(document.body)
        await flushMicrotasks()

        document.getElementById('open-btn').click()
        await flushMicrotasks()

        let frames = 0
        while (rafQueue.length > 0 && frames < 20) {
            flushAnimationFrame()
            await flushMicrotasks()
            frames++
        }

        await flushPostActivation()

        expect(frames).toBe(11)
        expect(rafQueue.length).toBe(0)
    })
})
