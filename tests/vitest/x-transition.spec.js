// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { transition } from '../../packages/alpinejs/src/directives/x-transition.js'

let originalRequestAnimationFrame
let originalGetComputedStyle
let frameQueue = []

async function flushMicrotasks(count = 5) {
    for (let i = 0; i < count; i++) await Promise.resolve()
}

async function flushFrames() {
    while (frameQueue.length > 0) {
        let callbacks = frameQueue.splice(0)
        for (let cb of callbacks) {
            cb()
            // Browsers perform a microtask checkpoint after each rAF callback.
            await flushMicrotasks()
        }
    }
}

function attachRealTransition(el, { enter = {}, leave = {} }) {
    let applyStyles = (node, styles) => {
        let previous = {}
        for (let [k, v] of Object.entries(styles)) {
            previous[k] = node.style[k]
            node.style[k] = v
        }
        return () => {
            for (let [k, v] of Object.entries(previous)) {
                node.style[k] = v
            }
        }
    }

    el._x_transition = {
        enter: { during: enter.during || {}, start: enter.start || {}, end: enter.end || {} },
        leave: { during: leave.during || {}, start: leave.start || {}, end: leave.end || {} },
        in(before = () => {}, after = () => {}) {
            transition(el, applyStyles, this.enter, before, after)
        },
        out(before = () => {}, after = () => {}) {
            transition(el, applyStyles, this.leave, before, after)
        },
    }
}

describe('x-transition _x_toggleAndCascadeWithTransitions', () => {
    beforeEach(() => {
        frameQueue = []
        document.body.innerHTML = ''
        Object.defineProperty(document, 'visibilityState', {
            configurable: true,
            value: 'visible',
        })
        originalRequestAnimationFrame = globalThis.requestAnimationFrame
        originalGetComputedStyle = globalThis.getComputedStyle
        globalThis.requestAnimationFrame = (cb) => {
            frameQueue.push(cb)
            return frameQueue.length
        }
        globalThis.getComputedStyle = () => ({
            transitionDuration: '0.1s',
            transitionDelay: '0s',
            animationDuration: '0s',
        })
    })

    afterEach(() => {
        vi.useRealTimers()
        globalThis.requestAnimationFrame = originalRequestAnimationFrame
        globalThis.getComputedStyle = originalGetComputedStyle
    })

    it('keeps element hidden when toggled false -> true -> false within one frame', async () => {
        let el = document.createElement('div')
        document.body.appendChild(el)

        let shown = true
        let showCalls = 0
        let hideCalls = 0
        let show = () => {
            showCalls++
            shown = true
            el.style.removeProperty('display')
        }
        let hide = () => {
            hideCalls++
            shown = false
            el.style.setProperty('display', 'none')
        }

        el._x_toggleAndCascadeWithTransitions(el, false, show, hide)
        await flushMicrotasks()
        el._x_toggleAndCascadeWithTransitions(el, true, show, hide)
        await flushMicrotasks()
        el._x_toggleAndCascadeWithTransitions(el, false, show, hide)
        await flushMicrotasks()

        await flushFrames()

        expect(shown).toBe(false)
        expect(el.style.display).toBe('none')
        expect(showCalls).toBe(0)
        expect(hideCalls).toBe(1)
    })

    it('keeps element visible when toggled true -> false -> true within one frame', async () => {
        let el = document.createElement('div')
        el.style.setProperty('display', 'none')
        document.body.appendChild(el)

        let shown = false
        let showCalls = 0
        let hideCalls = 0
        let show = () => {
            showCalls++
            shown = true
            el.style.removeProperty('display')
        }
        let hide = () => {
            hideCalls++
            shown = false
            el.style.setProperty('display', 'none')
        }

        el._x_toggleAndCascadeWithTransitions(el, true, show, hide)
        await flushMicrotasks()
        el._x_toggleAndCascadeWithTransitions(el, false, show, hide)
        await flushMicrotasks()
        el._x_toggleAndCascadeWithTransitions(el, true, show, hide)
        await flushMicrotasks()

        await flushFrames()

        expect(shown).toBe(true)
        expect(el.style.display).toBe('')
        expect(showCalls).toBe(1)
        expect(hideCalls).toBe(0)
    })

    it('keeps element hidden when toggled false -> true -> false in a hidden tab', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        Object.defineProperty(document, 'visibilityState', {
            configurable: true,
            value: 'hidden',
        })

        let el = document.createElement('div')
        document.body.appendChild(el)

        let shown = true
        let show = () => {
            shown = true
            el.style.removeProperty('display')
        }
        let hide = () => {
            shown = false
            el.style.setProperty('display', 'none')
        }

        el._x_toggleAndCascadeWithTransitions(el, false, show, hide)
        await flushMicrotasks()
        el._x_toggleAndCascadeWithTransitions(el, true, show, hide)
        await flushMicrotasks()
        el._x_toggleAndCascadeWithTransitions(el, false, show, hide)
        await flushMicrotasks()

        await vi.runAllTimersAsync()

        expect(shown).toBe(false)
        expect(el.style.display).toBe('none')
    })

    it('does not invoke stale show when an enter transition is cancelled in the same frame', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        let el = document.createElement('div')
        el.style.setProperty('display', 'none')
        document.body.appendChild(el)

        attachRealTransition(el, {
            enter: { during: { transition: 'opacity 100ms' }, start: { opacity: '0' }, end: { opacity: '1' } },
            leave: { during: { transition: 'opacity 100ms' }, start: { opacity: '1' }, end: { opacity: '0' } },
        })

        let showCalls = 0
        let hideCalls = 0
        let show = () => {
            showCalls++
            el.style.removeProperty('display')
        }
        let hide = () => {
            hideCalls++
            el.style.setProperty('display', 'none')
        }

        el._x_toggleAndCascadeWithTransitions(el, true, show, hide)
        await flushMicrotasks()
        el._x_toggleAndCascadeWithTransitions(el, false, show, hide)
        await flushMicrotasks()

        expect(showCalls).toBe(0)

        await flushFrames()
        await vi.runAllTimersAsync()

        expect(showCalls).toBe(0)
        expect(hideCalls).toBe(1)
        expect(el.style.display).toBe('none')
    })

    it('cancels an active leave-only transition cleanly when re-shown', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        let el = document.createElement('div')
        document.body.appendChild(el)

        attachRealTransition(el, {
            leave: { during: { transition: 'opacity 100ms' }, start: { opacity: '1' }, end: { opacity: '0' } },
        })

        let shown = true
        let show = () => {
            shown = true
            el.style.removeProperty('display')
        }
        let hide = () => {
            shown = false
            el.style.setProperty('display', 'none')
        }

        el._x_toggleAndCascadeWithTransitions(el, false, show, hide)
        await flushMicrotasks()
        expect(el._x_transitioning).toBeDefined()

        el._x_toggleAndCascadeWithTransitions(el, true, show, hide)
        await flushMicrotasks()

        expect(el._x_transitioning).toBeUndefined()
        expect(el._x_hidePromise).toBeUndefined()

        await flushFrames()
        await vi.runAllTimersAsync()

        expect(shown).toBe(true)
        expect(el.style.display).toBe('')
        expect(el.style.opacity).toBe('')
    })

    it('cancels an active leave transition cleanly when re-shown with enter transition', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        let el = document.createElement('div')
        document.body.appendChild(el)

        attachRealTransition(el, {
            enter: { during: { transition: 'opacity 100ms' }, start: { opacity: '0' }, end: { opacity: '1' } },
            leave: { during: { transition: 'opacity 100ms' }, start: { opacity: '1' }, end: { opacity: '0' } },
        })

        let shown = true
        let show = () => { shown = true }
        let hide = () => { shown = false }

        el._x_toggleAndCascadeWithTransitions(el, false, show, hide)
        await flushMicrotasks()
        el._x_toggleAndCascadeWithTransitions(el, true, show, hide)
        await flushMicrotasks()

        await flushFrames()
        await vi.runAllTimersAsync()

        expect(shown).toBe(true)
        expect(el._x_hidePromise).toBeUndefined()
        expect(el._x_transitioning).toBeUndefined()
    })

    it('still hides a child when a hiding parent is re-shown within the same frame', async () => {
        let parent = document.createElement('div')
        let child = document.createElement('div')
        parent.appendChild(child)
        document.body.appendChild(parent)

        let parentShown = true
        let childShown = true
        let showParent = () => { parentShown = true }
        let hideParent = () => { parentShown = false }
        let showChild = () => { childShown = true }
        let hideChild = () => { childShown = false }

        parent._x_toggleAndCascadeWithTransitions(parent, false, showParent, hideParent)
        child._x_toggleAndCascadeWithTransitions(child, false, showChild, hideChild)
        await flushMicrotasks()
        parent._x_toggleAndCascadeWithTransitions(parent, true, showParent, hideParent)
        await flushMicrotasks()

        await flushFrames()

        expect(parentShown).toBe(true)
        expect(childShown).toBe(false)
    })

    it('still hides both parent and child on parent false -> true -> false with a hiding child', async () => {
        let parent = document.createElement('div')
        let child = document.createElement('div')
        parent.appendChild(child)
        document.body.appendChild(parent)

        let parentShown = true
        let childShown = true
        let showParent = () => { parentShown = true }
        let hideParent = () => { parentShown = false }
        let showChild = () => { childShown = true }
        let hideChild = () => { childShown = false }

        parent._x_toggleAndCascadeWithTransitions(parent, false, showParent, hideParent)
        child._x_toggleAndCascadeWithTransitions(child, false, showChild, hideChild)
        await flushMicrotasks()
        parent._x_toggleAndCascadeWithTransitions(parent, true, showParent, hideParent)
        await flushMicrotasks()
        parent._x_toggleAndCascadeWithTransitions(parent, false, showParent, hideParent)
        await flushMicrotasks()

        await flushFrames()

        expect(parentShown).toBe(false)
        expect(childShown).toBe(false)
    })

    it('still cascades nested hides when both parent and child stay hidden', async () => {
        let parent = document.createElement('div')
        let child = document.createElement('div')
        parent.appendChild(child)
        document.body.appendChild(parent)

        let order = []
        let hideParent = () => order.push('parent')
        let hideChild = () => order.push('child')

        parent._x_toggleAndCascadeWithTransitions(parent, false, () => {}, hideParent)
        child._x_toggleAndCascadeWithTransitions(child, false, () => {}, hideChild)
        await flushMicrotasks()

        await flushFrames()

        expect(order).toEqual(['child', 'parent'])
    })
})
