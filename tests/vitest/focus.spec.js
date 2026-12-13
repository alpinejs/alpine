// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { trapInstances } = vi.hoisted(() => ({ trapInstances: [] }))

vi.mock('focus-trap', () => ({
    createFocusTrap: (el, options) => {
        const trap = {
            active: false,
            activate() {
                this.active = true
                options.onPostActivate?.()
            },
            deactivate() {
                this.active = false
            },
        }

        trapInstances.push(trap)

        return trap
    },
}))

vi.mock('tabbable', () => ({
    focusable: () => [],
    isFocusable: () => false,
}))

import focus from '../../packages/focus/src/index.js'

let directiveHandler
let valueCallback
let cleanupCallbacks

const Alpine = {
    magic() {},
    directive(name, callback) {
        if (name === 'trap') directiveHandler = callback
    },
    skipDuringClone: callback => callback,
    nextTick: callback => Promise.resolve().then(callback),
}

focus(Alpine)

function mountTrap({ value = true, modifiers = [] } = {}) {
    document.body.innerHTML = `
        <div id="trap"><button id="inside">inside</button></div>
        <div id="sibling">sibling</div>
    `

    valueCallback = undefined
    cleanupCallbacks = []

    directiveHandler(document.getElementById('trap'), { expression: 'open', modifiers }, {
        effect: callback => callback(),
        evaluateLater: () => callback => {
            valueCallback = callback
            callback(value)
        },
        cleanup: callback => cleanupCallbacks.push(callback),
    })

    return {
        setValue: newValue => valueCallback(newValue),
        cleanup: () => cleanupCallbacks.forEach(callback => callback()),
        trap: () => trapInstances[trapInstances.length - 1],
    }
}

describe('x-trap', () => {
    beforeEach(() => {
        vi.useFakeTimers()
        trapInstances.length = 0
    })

    afterEach(() => {
        vi.useRealTimers()
        document.body.innerHTML = ''
    })

    it('activates the trap after the activation tick', () => {
        const fixture = mountTrap()

        expect(fixture.trap().active).toBe(false)

        vi.advanceTimersByTime(15)

        expect(fixture.trap().active).toBe(true)
    })

    it('cancels a pending activation when the value turns false', () => {
        const fixture = mountTrap()

        fixture.setValue(false)
        vi.advanceTimersByTime(15)

        expect(fixture.trap().active).toBe(false)
    })

    it('cancels a pending activation when the directive is cleaned up', () => {
        const fixture = mountTrap()

        fixture.cleanup()
        vi.advanceTimersByTime(15)

        expect(fixture.trap().active).toBe(false)
    })

    it('applies and removes inert around a normal open/close', async () => {
        const fixture = mountTrap({ modifiers: ['inert'] })

        vi.advanceTimersByTime(15)
        await Promise.resolve()
        await Promise.resolve()

        expect(document.getElementById('sibling').getAttribute('aria-hidden')).toBe('true')

        fixture.setValue(false)

        expect(document.getElementById('sibling').hasAttribute('aria-hidden')).toBe(false)
    })

    it('does not apply inert when the trap closes before the post-activation tick', async () => {
        const fixture = mountTrap({ modifiers: ['inert'] })

        vi.advanceTimersByTime(15)
        fixture.setValue(false)
        await Promise.resolve()
        await Promise.resolve()

        expect(document.getElementById('sibling').hasAttribute('aria-hidden')).toBe(false)
    })

    it('does not touch siblings when cleaned up before activation', async () => {
        const fixture = mountTrap({ modifiers: ['inert'] })

        fixture.cleanup()
        vi.advanceTimersByTime(15)
        await Promise.resolve()
        await Promise.resolve()

        expect(document.getElementById('sibling').hasAttribute('aria-hidden')).toBe(false)
    })
})
