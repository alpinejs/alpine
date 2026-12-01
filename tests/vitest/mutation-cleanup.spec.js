// @vitest-environment jsdom

import { describe, it, expect } from 'vitest';
import Alpine from '../../packages/alpinejs/src/index.js';

describe('removed wrapper cleanup', () => {
    it('destroys components inside a removed element without an Alpine marker', async () => {
        document.body.innerHTML = `
            <article><div id="component" x-data></div></article>
        `;

        Alpine.start();

        const component = document.getElementById('component');
        expect(component._x_marker).toBeTruthy();

        document.querySelector('article').remove();
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(component._x_marker).toBeUndefined();
    });
});
