// @vitest-environment jsdom

import { describe, it, expect, vi } from 'vitest';
import { flushObserver, flushPendingMutations, startObservingMutations, stopObservingMutations } from '../../packages/alpinejs/src/mutation.js';

describe('mutation queue', () => {
    it('drains queued callbacks without repeatedly shifting the array', () => {
        startObservingMutations();

        for (let i = 0; i < 50000; i++) {
            flushObserver();
        }

        // shift() copies the remaining entries on the large-array path, which is
        // what made draining a full x-for update quadratic.
        const shift = vi.spyOn(Array.prototype, 'shift');

        flushPendingMutations();

        expect(shift).not.toHaveBeenCalled();

        stopObservingMutations();
    });
});
