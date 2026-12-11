// @vitest-environment jsdom

import { describe, it, expect, beforeEach } from 'vitest'
import Alpine from '../../packages/alpinejs/src/index.js'
import { morph } from '../../packages/morph/src/morph.js'

describe('form controls named "attributes"', () => {
    beforeEach(() => {
        document.body.innerHTML = ''
    })

    it('initializes a form containing a control named attributes', async () => {
        document.body.innerHTML = `
            <form x-data="{ active: true, message: 'ready' }">
                <select name="attributes">
                    <option value="1">One</option>
                    <option value="2">Two</option>
                </select>
                <span x-show="active" x-text="message"></span>
                <button type="button" @click="message = 'updated'">Update</button>
            </form>
        `

        let form = document.querySelector('form')

        // In browsers, the named control shadows the form element's native
        // attributes property. jsdom does not implement that named getter,
        // so define the same shadowing property explicitly here. The
        // Cypress regression test covers the native browser behaviour.
        Object.defineProperty(form, 'attributes', { value: form.querySelector('select') })
        expect(form.attributes).toBe(form.querySelector('select'))

        expect(() => Alpine.initTree(form)).not.toThrow()
        await Alpine.nextTick()

        expect(form.querySelector('span').textContent).toBe('ready')
        expect(form.querySelector('span').style.display).not.toBe('none')

        form.querySelector('button').click()
        await Alpine.nextTick()

        expect(form.querySelector('span').textContent).toBe('updated')
    })

    it('initializes a nested form with multiple controls named attributes', async () => {
        document.body.innerHTML = `
            <div x-data="{ message: 'nested' }">
                <form x-init="$el.setAttribute('data-initialized', 'yes')">
                    <input name="attributes" value="one">
                    <input name="attributes" value="two">
                    <span x-text="message"></span>
                </form>
            </div>
        `

        let root = document.querySelector('div')
        let form = document.querySelector('form')

        Object.defineProperty(form, 'attributes', { value: form.querySelectorAll('[name="attributes"]') })
        expect(form.attributes).not.toBeInstanceOf(NamedNodeMap)

        expect(() => Alpine.initTree(root)).not.toThrow()
        await Alpine.nextTick()

        expect(form.getAttribute('data-initialized')).toBe('yes')
        expect(form.querySelector('span').textContent).toBe('nested')
    })

    it('morphs attributes on a form containing a control named attributes', () => {
        document.body.innerHTML = `
            <form class="before" data-remove="yes">
                <select name="attributes">
                    <option value="1">One</option>
                </select>
            </form>
        `

        let form = document.querySelector('form')
        Object.defineProperty(form, 'attributes', { value: form.querySelector('select') })

        morph(form, `
            <form class="after" data-added="yes">
                <select name="attributes">
                    <option value="1">One</option>
                </select>
            </form>
        `)

        expect(form.getAttribute('class')).toBe('after')
        expect(form.hasAttribute('data-remove')).toBe(false)
        expect(form.getAttribute('data-added')).toBe('yes')
        expect(form.querySelector('select').name).toBe('attributes')
    })
})
