// @vitest-environment jsdom

import { describe, it, expect } from 'vitest';
import { setStyles } from '../../packages/alpinejs/src/utils/styles.js';

describe('setStyles', () => {
    it('restores existing CSS custom properties on cleanup', () => {
        let el = document.createElement('div');
        el.style.setProperty('--theme-color', 'blue');

        let undo = setStyles(el, { '--theme-color': 'red' });

        expect(el.style.getPropertyValue('--theme-color')).toBe('red');

        undo();

        expect(el.style.getPropertyValue('--theme-color')).toBe('blue');
    });

    it('restores existing kebab-case and camelCase styles on cleanup', () => {
        let el = document.createElement('div');
        el.style.setProperty('background-color', 'blue');
        el.style.setProperty('color', 'green');

        let undo = setStyles(el, { backgroundColor: 'red', 'color': 'yellow' });

        expect(el.style.getPropertyValue('background-color')).toBe('red');
        expect(el.style.getPropertyValue('color')).toBe('yellow');

        undo();

        expect(el.style.getPropertyValue('background-color')).toBe('blue');
        expect(el.style.getPropertyValue('color')).toBe('green');
    });
});
