// @vitest-environment jsdom

import { describe, expect, it } from 'vitest'
import Alpine from '../../packages/alpinejs/src/index.js'
import morphPlugin from '../../packages/morph/src/index.js'

Alpine.plugin(morphPlugin)

document.body.innerHTML = `
    <div x-data>
        <button id="ping" @click="$dispatch('ping')"></button>
    </div>

    <article id="wrapper">
        <div id="component" x-data @ping.window="window.__pings = (window.__pings || 0) + 1"></div>
    </article>

    <section id="morph-target">
        <div id="morph-component" x-data @ping.window="window.__pings = (window.__pings || 0) + 1"></div>
    </section>

    <div id="static"><span>plain</span></div>

    <div id="keeper" x-data></div>
`

Alpine.start()

let tick = () => new Promise(resolve => setTimeout(resolve, 0))

describe('removed wrapper cleanup', () => {
    it('destroys components inside a removed element without an Alpine marker', async () => {
        window.__pings = 0

        let component = document.getElementById('component')

        expect(component._x_marker).toBeTruthy()

        document.getElementById('ping').click()

        expect(window.__pings).toBe(2)

        document.getElementById('wrapper').remove()

        await tick()

        expect(component._x_marker).toBeUndefined()

        document.getElementById('ping').click()

        expect(window.__pings).toBe(3)
    })

    it('leaves unrelated components alone when a plain element is removed', async () => {
        document.getElementById('static').remove()

        await tick()

        expect(document.getElementById('keeper')._x_marker).toBeTruthy()
        expect(document.getElementById('morph-component')._x_marker).toBeTruthy()
    })

    it('keeps state when an initialized element is moved', async () => {
        document.body.insertAdjacentHTML('beforeend', `
            <div id="move-wrapper">
                <div id="move-component" x-data></div>
            </div>
        `)

        await tick()

        let component = document.getElementById('move-component')

        expect(component._x_marker).toBeTruthy()

        document.getElementById('keeper').appendChild(component)

        await tick()

        expect(component._x_marker).toBeTruthy()
    })

    it('destroys components inside a plain element replaced by morph', async () => {
        let component = document.getElementById('morph-component')
        let target = document.getElementById('morph-target')

        Alpine.morph(target, '<aside><div id="morph-replacement" x-data></div></aside>')

        await tick()

        expect(component._x_marker).toBeUndefined()
        expect(document.getElementById('morph-replacement')._x_marker).toBeTruthy()
    })
})
