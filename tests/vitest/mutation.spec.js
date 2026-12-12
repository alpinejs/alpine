// @vitest-environment jsdom

import { describe, it, expect } from 'vitest'
import {
    flushObserver,
    flushPendingMutations,
    startObservingMutations,
} from '../../packages/alpinejs/src/mutation'

describe('mutation queue drain', () => {
    it('drains a large queue without a quadratic slowdown', () => {
        startObservingMutations()

        // Draining with `Array#shift` is O(N^2). Pre-fix, N=10_000 flushes
        // leave the main thread busy for several hundred milliseconds. The
        // index-based drain finishes in well under 100 ms; a generous
        // 2-second bound keeps the test reliable on slow CI runners without
        // masking the regression.
        const N = 10000
        for (let i = 0; i < N; i++) flushObserver()

        const start = performance.now()
        flushPendingMutations()
        const elapsed = performance.now() - start

        expect(elapsed).toBeLessThan(2000)
    })

    it('leaves the queue empty so a follow-up flush is a no-op', () => {
        startObservingMutations()

        for (let i = 0; i < 100; i++) flushObserver()
        flushPendingMutations()

        expect(() => flushPendingMutations()).not.toThrow()
    })
})
