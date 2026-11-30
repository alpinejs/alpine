// @vitest-environment jsdom

import { describe, it, expect } from 'vitest';

describe('CSP parser global scan', () => {
    it('should not read deprecated globals', async () => {
        const names = [
            'fence',
            'fullScreen',
            'InstallTrigger',
            'onmozfullscreenchange',
            'onmozfullscreenerror',
        ];
        const reads = [];

        for (const name of names) {
            Object.defineProperty(globalThis, name, {
                configurable: true,
                get() {
                    reads.push(name);
                    return {};
                },
            });
        }

        await import('../../packages/csp/src/parser.js?global-scan');

        expect(reads).toEqual([]);
    });
});
