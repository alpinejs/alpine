// @vitest-environment jsdom

import { describe, it, expect, beforeAll } from 'vitest';
import Alpine from '../../packages/csp/src/index.js';
import { cspRawEvaluator } from '../../packages/csp/src/evaluator.js';

beforeAll(() => Alpine.start())

describe('cspRawEvaluator', () => {
    it('simple expression', () => {
        let element = { parentNode: null, _x_dataStack: [] }

        expect(cspRawEvaluator(element, '42')).toBe(42)
    });

    it('with scope', () => {
        let element = { parentNode: null, _x_dataStack: [] }

        expect(cspRawEvaluator(element, 'foo', { scope: { foo: 42 } })).toBe(42)
    });

    it('with params', () => {
        let element = { parentNode: null, _x_dataStack: [] }

        expect(cspRawEvaluator(element, 'fn', { scope: { fn: (i) => i }, params: [42] })).toBe(42)
    });

    it('auto-evaluating function expression', () => {
        let element = { parentNode: null, _x_dataStack: [] }

        let scope = { getAnswer: () => 42 }

        expect(cspRawEvaluator(element, 'getAnswer()', { scope })).toBe(42)
    });

    it('non auto-evaluating function expression', () => {
        let element = { parentNode: null, _x_dataStack: [] }

        let scope = { getAnswer: () => 42 }

        Alpine.dontAutoEvaluateFunctions(() => {
            let fn = cspRawEvaluator(element, 'getAnswer', { scope })
            expect(fn()).toBe(42)
        })
    });

    it('property access', () => {
        let element = { parentNode: null, _x_dataStack: [] }

        let scope = { user: { name: 'John' } }

        expect(cspRawEvaluator(element, 'user.name', { scope })).toBe('John')
    });

    it('method calls preserve context', () => {
        let element = { parentNode: null, _x_dataStack: [] }

        let scope = {
            counter: {
                count: 5,
                getCount() { return this.count }
            }
        }

        expect(cspRawEvaluator(element, 'counter.getCount()', { scope })).toBe(5)
    });

    it('ternary expressions', () => {
        let element = { parentNode: null, _x_dataStack: [] }

        expect(cspRawEvaluator(element, 'true ? 1 : 2')).toBe(1)
        expect(cspRawEvaluator(element, 'false ? 1 : 2')).toBe(2)
    });

    it('arithmetic operations', () => {
        let element = { parentNode: null, _x_dataStack: [] }

        expect(cspRawEvaluator(element, '2 + 3 * 4')).toBe(14)
        expect(cspRawEvaluator(element, '(2 + 3) * 4')).toBe(20)
    });

    it('comparison operations', () => {
        let element = { parentNode: null, _x_dataStack: [] }

        expect(cspRawEvaluator(element, '5 > 3')).toBe(true)
        expect(cspRawEvaluator(element, '5 === 5')).toBe(true)
        expect(cspRawEvaluator(element, '5 === "5"')).toBe(false)
    });

    it('logical operations', () => {
        let element = { parentNode: null, _x_dataStack: [] }

        expect(cspRawEvaluator(element, 'true && false')).toBe(false)
        expect(cspRawEvaluator(element, 'true || false')).toBe(true)
        expect(cspRawEvaluator(element, '!false')).toBe(true)
    });

    it('&& evaluates right side when left side is truthy', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let rightCalled = false
        let scope = {
            left: true,
            right: () => { rightCalled = true; return 'from right' },
        }

        expect(cspRawEvaluator(element, 'left && right()', { scope })).toBe('from right')
        expect(rightCalled).toBe(true)
    });

    it('&& short-circuits when left side is falsy', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let rightCalled = false
        let scope = {
            left: false,
            right: () => { rightCalled = true; return true },
        }

        expect(cspRawEvaluator(element, 'left && right()', { scope })).toBe(false)
        expect(rightCalled).toBe(false)
    });

    it('|| short-circuits when left side is truthy', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let rightCalled = false
        let scope = {
            left: true,
            right: () => { rightCalled = true; return false },
        }

        expect(cspRawEvaluator(element, 'left || right()', { scope })).toBe(true)
        expect(rightCalled).toBe(false)
    });

    it('|| evaluates right side when left side is falsy', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let rightCalled = false
        let scope = {
            left: false,
            right: () => { rightCalled = true; return 'from right' },
        }

        expect(cspRawEvaluator(element, 'left || right()', { scope })).toBe('from right')
        expect(rightCalled).toBe(true)
    });
});

describe('MemberExpression assignments', () => {
    it('simple dot-path assignment (x-model="form.name" setter)', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { form: { name: '' }, __placeholder: 'Alice' }

        cspRawEvaluator(element, 'form.name = __placeholder', { scope })

        expect(scope.form.name).toBe('Alice')
    });

    it('nested dot-path assignment', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { a: { b: { c: 0 } }, __placeholder: 42 }

        cspRawEvaluator(element, 'a.b.c = __placeholder', { scope })

        expect(scope.a.b.c).toBe(42)
    });

    it('computed property assignment', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { obj: {}, key: 'x', __placeholder: 1 }

        cspRawEvaluator(element, 'obj[key] = __placeholder', { scope })

        expect(scope.obj.x).toBe(1)
    });

    it('assignment returns the assigned value', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { form: { name: '' }, __placeholder: 'Alice' }

        let result = cspRawEvaluator(element, 'form.name = __placeholder', { scope })

        expect(result).toBe('Alice')
    });

    it('computed property with string literal key', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { obj: {}, __placeholder: 'hello' }

        cspRawEvaluator(element, "obj['key'] = __placeholder", { scope })

        expect(scope.obj.key).toBe('hello')
    });

    it('array index assignment', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { arr: ['a', 'b', 'c'], __placeholder: 'z' }

        cspRawEvaluator(element, 'arr[0] = __placeholder', { scope })

        expect(scope.arr[0]).toBe('z')
        expect(scope.arr).toEqual(['z', 'b', 'c'])
    });

    it('right-hand side reads a member expression', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { form: { name: '' }, other: { value: 'Bob' } }

        cspRawEvaluator(element, 'form.name = other.value', { scope })

        expect(scope.form.name).toBe('Bob')
    });

    it('identifier assignment still works (regression guard)', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { name: '', __placeholder: 'Carol' }

        cspRawEvaluator(element, 'name = __placeholder', { scope })

        expect(scope.name).toBe('Carol')
    });

    it('dangerous keyword assignment is still blocked', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { obj: {}, __placeholder: 'evil' }

        expect(() => {
            cspRawEvaluator(element, 'obj.__proto__ = __placeholder', { scope })
        }).toThrow('prohibited')

        expect(() => {
            cspRawEvaluator(element, 'obj.constructor = __placeholder', { scope })
        }).toThrow('prohibited')

        expect(() => {
            cspRawEvaluator(element, 'obj.prototype = __placeholder', { scope })
        }).toThrow('prohibited')
    });

    it('DOM node check takes precedence over dangerous keyword check', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let domNode = document.createElement('div')
        let scope = { $el: domNode, __placeholder: 'evil' }

        expect(() => {
            cspRawEvaluator(element, '$el.__proto__ = __placeholder', { scope })
        }).toThrow('DOM objects are prohibited')
    });

    it('DOM node update check takes precedence over dangerous keyword check', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let domNode = document.createElement('div')
        let scope = { $el: domNode }

        expect(() => {
            cspRawEvaluator(element, '$el.__proto__++', { scope })
        }).toThrow('DOM objects are prohibited')
    });

    it('postfix increment on scope object', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { obj: { count: 0 } }

        let result = cspRawEvaluator(element, 'obj.count++', { scope })

        expect(scope.obj.count).toBe(1)
        expect(result).toBe(0)
    });

    it('prefix increment on scope object', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { obj: { count: 0 } }

        let result = cspRawEvaluator(element, '++obj.count', { scope })

        expect(scope.obj.count).toBe(1)
        expect(result).toBe(1)
    });

    it('decrement on scope object', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { obj: { count: 5 } }

        cspRawEvaluator(element, 'obj.count--', { scope })

        expect(scope.obj.count).toBe(4)
    });

    it('computed property update expression', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { obj: { x: 10 }, key: 'x' }

        cspRawEvaluator(element, 'obj[key]++', { scope })

        expect(scope.obj.x).toBe(11)
    });

    it('dangerous keyword update expression is blocked on scope object', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { obj: {} }

        expect(() => {
            cspRawEvaluator(element, 'obj.__proto__++', { scope })
        }).toThrow('prohibited')
    });

    it('DOM node property assignment is blocked', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let domNode = document.createElement('div')
        let scope = { $el: domNode, __placeholder: 'evil' }

        expect(() => {
            cspRawEvaluator(element, '$el.innerHTML = __placeholder', { scope })
        }).toThrow('DOM objects are prohibited')

        expect(() => {
            cspRawEvaluator(element, '$el.textContent = __placeholder', { scope })
        }).toThrow('DOM objects are prohibited')
    });

    it('DOM node update expression is blocked', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let domNode = document.createElement('div')
        domNode.count = 5
        let scope = { $el: domNode }

        expect(() => {
            cspRawEvaluator(element, '$el.count++', { scope })
        }).toThrow('DOM objects are prohibited')
    });

    it('setAttribute is blocked via keyword blocklist', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let domNode = document.createElement('div')
        let scope = { $el: domNode }

        expect(() => {
            cspRawEvaluator(element, '$el.setAttribute("onclick", "alert(1)")', { scope })
        }).toThrow('prohibited')
    });

    it('setAttributeNS is blocked via keyword blocklist', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let domNode = document.createElement('div')
        let scope = { $el: domNode }

        expect(() => {
            cspRawEvaluator(element, '$el.setAttributeNS(null, "onclick", "alert(1)")', { scope })
        }).toThrow('prohibited')
    });

    it('setAttribute via computed property is blocked', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let domNode = document.createElement('div')
        let scope = { $el: domNode, method: 'setAttribute' }

        expect(() => {
            cspRawEvaluator(element, '$el[method]("onclick", "alert(1)")', { scope })
        }).toThrow('prohibited')
    });

    it('CSSStyleDeclaration assignment is blocked', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let domNode = document.createElement('div')
        let scope = { style: domNode.style, __placeholder: 'red' }

        expect(() => {
            cspRawEvaluator(element, 'style.background = __placeholder', { scope })
        }).toThrow('DOM objects are prohibited')
    });

    it('DOMStringMap assignment is blocked', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let domNode = document.createElement('div')
        let scope = { dataset: domNode.dataset, __placeholder: 'evil' }

        expect(() => {
            cspRawEvaluator(element, 'dataset.key = __placeholder', { scope })
        }).toThrow('DOM objects are prohibited')
    });
});

describe('DOM access restrictions', () => {
    function domEl() {
        let node = document.createElement('div')
        node.innerHTML = '<template></template>'
        return node
    }

    it('document objects are not accessible', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { doc: document }

        expect(() => cspRawEvaluator(element, 'doc', { scope })).toThrow('prohibited')
    });

    it('an owner document reached through the DOM is not accessible', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { $el: domEl() }

        expect(() => {
            cspRawEvaluator(element, "$el.querySelector('template').content.ownerDocument", { scope })
        }).toThrow('prohibited')
    });

    it('element factory methods are blocked', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { doc: document }

        expect(() => cspRawEvaluator(element, "doc.createElement('div')", { scope })).toThrow('prohibited')
        expect(() => cspRawEvaluator(element, "doc.createElementNS('http://www.w3.org/2000/svg', 'a')", { scope })).toThrow('prohibited')
    });

    it('svg script elements are treated like script elements', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let node = document.createElementNS('http://www.w3.org/2000/svg', 'script')
        let scope = { s: node }

        // jsdom does not always implement the SVG script interface; assert only when it does.
        if (typeof SVGScriptElement !== 'undefined' && node instanceof SVGScriptElement) {
            expect(() => cspRawEvaluator(element, 's', { scope })).toThrow('prohibited')
        }
    });

    it('node insertion methods are blocked', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { $el: domEl(), child: document.createElement('span') }

        for (let method of ['appendChild', 'insertBefore', 'replaceChild', 'insertAdjacentElement']) {
            expect(() => cspRawEvaluator(element, `$el.${method}(child)`, { scope })).toThrow('prohibited')
        }
    });

    it('writes to non-node DOM wrappers are blocked', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let anchor = document.createElementNS('http://www.w3.org/2000/svg', 'a')
        let scope = { ref: anchor.href, val: 'x' }

        if (typeof SVGAnimatedString !== 'undefined' && scope.ref instanceof SVGAnimatedString) {
            expect(() => cspRawEvaluator(element, 'ref.baseVal = val', { scope })).toThrow('prohibited')
        }
    });

    it('component methods named like DOM helpers still work', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { list: { items: [], append(x) { this.items.push(x); return this.items.length } } }

        expect(cspRawEvaluator(element, "list.append('a')", { scope })).toBe(1)
    });

    it('computed keys are normalized before they are checked', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { item: new (class Item {})() }

        expect(() => cspRawEvaluator(element, "item[['constructor']]", { scope })).toThrow('prohibited')
    });

    it('identifiers are checked', () => {
        let element = { parentNode: null, _x_dataStack: [] }

        expect(() => cspRawEvaluator(element, '__proto__', { scope: {} })).toThrow('prohibited')
    });

    it('called functions are checked', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { o: { f: Function } }

        expect(() => cspRawEvaluator(element, "o.f('')", { scope })).toThrow('prohibited')
    });

    it('more element methods are restricted', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { $el: domEl() }

        for (let method of ['setHTML', 'setHTMLUnsafe', '__lookupGetter__', '__lookupSetter__']) {
            expect(() => cspRawEvaluator(element, `$el.${method}`, { scope })).toThrow('prohibited')
        }
    });

    it('ordinary computed keys still work', () => {
        let element = { parentNode: null, _x_dataStack: [] }
        let scope = { items: ['a', 'b'], map: { x: 1, 2: 'two' }, key: 'x', n: 2 }

        expect(cspRawEvaluator(element, 'items[1]', { scope })).toBe('b')
        expect(cspRawEvaluator(element, 'map[key]', { scope })).toBe(1)
        expect(cspRawEvaluator(element, 'map[n]', { scope })).toBe('two')
        expect(cspRawEvaluator(element, "items[0] = 'z'", { scope })).toBe('z')
        expect(cspRawEvaluator(element, 'map[key]++', { scope })).toBe(1)
        expect(scope.map.x).toBe(2)
        expect(cspRawEvaluator(element, "{ [key]: 1 }", { scope })).toEqual({ x: 1 })
    });
});

describe('JSON.parse() intrinsic', () => {
    let element = { parentNode: null, _x_dataStack: [] }

    it('parses an object from a string literal', () => {
        expect(cspRawEvaluator(element, "JSON.parse('{\"recordKey\":\"1\",\"nested\":{\"a\":true,\"b\":null}}')"))
            .toEqual({ recordKey: '1', nested: { a: true, b: null } })
    });

    it('parses an array from a string literal', () => {
        expect(cspRawEvaluator(element, "JSON.parse('[1,\"two\",false]')")).toEqual([1, 'two', false])
    });

    it('parses the output of Laravel\'s Js::from(), with its unicode escapes', () => {
        expect(cspRawEvaluator(element, "JSON.parse('{\\u0022a\\u0022:\\u0022b \\u003Cc\\u003E\\u0022}')")).toEqual({ a: 'b <c>' })
    });

    it('can be used as an argument and as a member base', () => {
        let scope = { count: (items) => items.length }

        expect(cspRawEvaluator(element, "count(JSON.parse('[1,2,3]'))", { scope })).toBe(3)
        expect(cspRawEvaluator(element, "JSON.parse('{\"a\":{\"b\":2}}').a.b")).toBe(2)
    });

    it('returns a fresh value on every evaluation', () => {
        let first = cspRawEvaluator(element, "JSON.parse('[1]')")
        let second = cspRawEvaluator(element, "JSON.parse('[1]')")

        expect(first).not.toBe(second)
    });

    it('accepts a string from scope, not only a literal', () => {
        let scope = { raw: '{"ok":true}' }

        expect(cspRawEvaluator(element, 'JSON.parse(raw)', { scope })).toEqual({ ok: true })
    });

    it('rejects a non-string argument and a wrong arity', () => {
        expect(() => cspRawEvaluator(element, 'JSON.parse(42)')).toThrow()
        expect(() => cspRawEvaluator(element, "JSON.parse('[]', null)")).toThrow()
    });

    it('does not expose the rest of the JSON global', () => {
        expect(() => cspRawEvaluator(element, 'JSON.stringify(1)')).toThrow('Undefined variable: JSON')
        expect(() => cspRawEvaluator(element, 'JSON')).toThrow('Undefined variable: JSON')
        expect(() => cspRawEvaluator(element, "JSON['parse']('[]')")).toThrow('Undefined variable: JSON')
    });

    it('lets a JSON defined in scope take precedence', () => {
        let scope = { JSON: { parse: () => 'from scope' } }

        expect(cspRawEvaluator(element, "JSON.parse('[]')", { scope })).toBe('from scope')
    });
});
