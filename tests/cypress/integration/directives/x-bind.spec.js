import { beHidden, beVisible, haveText, beChecked, haveAttribute, haveClasses, haveProperty, haveValue, notBeChecked, notHaveAttribute, notHaveClasses, test, html } from '../../utils';

test('sets attribute bindings on initialize',
    html`
        <div x-data="{ foo: 'bar' }">
            <span x-ref="me" x-bind:foo="foo">[Subject]</span>
        </div>
    `,
    ({ get }) => get('span').should(haveAttribute('foo', 'bar'))
)

test('object bound to regular attribute is serialized as JSON',
    html`
        <div x-data="{ config: { year: 2024, month: 3 } }">
            <span :data-config="config"></span>
        </div>
    `,
    ({ get }) => get('span').should(haveAttribute('data-config', '{"year":2024,"month":3}'))
)

test('array bound to regular attribute is serialized as JSON',
    html`
        <div x-data="{ items: [1, 2, 3] }">
            <span :data-items="items"></span>
        </div>
    `,
    ({ get }) => get('span').should(haveAttribute('data-items', '[1,2,3]'))
)

test('sets undefined nested keys to empty string',
    html`
        <div x-data="{ nested: {} }">
            <span x-bind:foo="nested.field">
        </div>
    `,
    ({ get }) => get('span').should(haveAttribute('foo', ''))
)

test('style attribute bindings are added by string syntax',
    html`
        <div x-data="{ initialClass: 'foo' }">
            <span x-bind:class="initialClass"></span>
        </div>
    `,
    ({ get }) => get('span').should(haveClasses(['foo']))
)

test('aria-pressed/checked/expanded/selected attribute boolean values are cast to a true/false string',
    html`
        <div x-data="{ open: true }">
            <span x-bind:aria-pressed="open"></span>
            <span x-bind:aria-checked="open"></span>
            <span x-bind:aria-expanded="open"></span>
            <span x-bind:aria-selected="open"></span>

            <span x-bind:aria-pressed="false"></span>
            <span x-bind:aria-checked="false"></span>
            <span x-bind:aria-expanded="false"></span>
            <span x-bind:aria-selected="false"></span>
        </div>
    `,
    ({ get }) => {
        get('span:nth-of-type(1)').should(haveAttribute('aria-pressed', 'true'))
        get('span:nth-of-type(2)').should(haveAttribute('aria-checked', 'true'))
        get('span:nth-of-type(3)').should(haveAttribute('aria-expanded', 'true'))
        get('span:nth-of-type(4)').should(haveAttribute('aria-selected', 'true'))
        get('span:nth-of-type(5)').should(haveAttribute('aria-pressed', 'false'))
        get('span:nth-of-type(6)').should(haveAttribute('aria-checked', 'false'))
        get('span:nth-of-type(7)').should(haveAttribute('aria-expanded', 'false'))
        get('span:nth-of-type(8)').should(haveAttribute('aria-selected', 'false'))
    }
)

test('ARIA boolean attributes are removed when their binding becomes null',
    html`
        <div x-data="{ value: false }">
            <button @click="value = null" :aria-pressed="value" :aria-checked="value"
                :aria-expanded="value" :aria-selected="value">Clear state</button>
        </div>
    `,
    ({ get }) => {
        const attributes = ['aria-pressed', 'aria-checked', 'aria-expanded', 'aria-selected']

        attributes.forEach(name => get('button').should(haveAttribute(name, 'false')))
        get('button').click()
        attributes.forEach(name => get('button').should(notHaveAttribute(name)))
    }
)

test('non-boolean attributes set to null/undefined/false are removed from the element',
    html`
        <div x-data="{}">
            <a href="#hello" x-bind:href="null">null</a>
            <a href="#hello" x-bind:href="false">false</a>
            <a href="#hello" x-bind:href="undefined">undefined</a>
            <!-- custom attribute see https://github.com/alpinejs/alpine/issues/280 -->
            <span visible="true" x-bind:visible="null">null</span>
            <span visible="true" x-bind:visible="false">false</span>
            <span visible="true" x-bind:visible="undefined">undefined</span>

            <span hidden="true" x-bind:hidden="null">null</span>
            <span hidden="true" x-bind:hidden="false">false</span>
            <span hidden="true" x-bind:hidden="undefined">undefined</span>
        </div>
    `,
    ({ get }) => {
        get('a:nth-of-type(1)').should(notHaveAttribute('href'))
        get('a:nth-of-type(2)').should(notHaveAttribute('href'))
        get('a:nth-of-type(3)').should(notHaveAttribute('href'))
        get('span:nth-of-type(1)').should(notHaveAttribute('visible'))
        get('span:nth-of-type(2)').should(notHaveAttribute('visible'))
        get('span:nth-of-type(3)').should(notHaveAttribute('visible'))
        get('span:nth-of-type(4)').should(notHaveAttribute('hidden'))
        get('span:nth-of-type(5)').should(notHaveAttribute('hidden'))
        get('span:nth-of-type(6)').should(notHaveAttribute('hidden'))
    }
)

test('non-boolean empty string attributes are not removed',
    html`
        <div x-data>
            <a href="#hello" x-bind:href="''"></a>
        </div>
    `,
    ({ get }) => get('a').should(haveAttribute('href', ''))
)

test('boolean attribute values are set to their attribute name if true and removed if false',
    html`
        <div x-data="{ isSet: true }">
            <span @click="isSet = false" id="setToFalse">Set To False</span>

            <input x-bind:disabled="isSet"></input>
            <input x-bind:checked="isSet"></input>
            <input x-bind:required="isSet"></input>
            <input x-bind:readonly="isSet"></input>
            <details x-bind:open="isSet"></details>
            <select x-bind:multiple="isSet"></select>
            <option x-bind:selected="isSet"></option>
            <textarea x-bind:autofocus="isSet"></textarea>
            <dl x-bind:itemscope="isSet"></dl>
            <form 
                x-bind:novalidate="isSet"
                x-bind:inert="isSet"
            ></form>
            <iframe
                x-bind:allowfullscreen="isSet"
            ></iframe>
            <button x-bind:formnovalidate="isSet"></button>
            <audio
                x-bind:autoplay="isSet"
                x-bind:controls="isSet"
                x-bind:loop="isSet"
                x-bind:muted="isSet"
            ></audio>
            <video x-bind:playsinline="isSet"></video>
            <track x-bind:default="isSet" />
            <img x-bind:ismap="isSet" />
            <ol x-bind:reversed="isSet"></ol>
            <template 
                x-bind:shadowrootclonable="isSet"
                x-bind:shadowrootdelegatesfocus="isSet"
                x-bind:shadowrootserializable="isSet"
            ></template>
        </div>
    `,
    ({ get }) => {
        get('input:nth-of-type(1)').should(haveAttribute('disabled', 'disabled'))
        get('input:nth-of-type(2)').should(haveAttribute('checked', 'checked'))
        get('input:nth-of-type(3)').should(haveAttribute('required', 'required'))
        get('input:nth-of-type(4)').should(haveAttribute('readonly', 'readonly'))
        get('details').should(haveAttribute('open', 'open'))
        get('select').should(haveAttribute('multiple', 'multiple'))
        get('option').should(haveAttribute('selected', 'selected'))
        get('textarea').should(haveAttribute('autofocus', 'autofocus'))
        get('dl').should(haveAttribute('itemscope', 'itemscope'))
        get('form').should(haveAttribute('novalidate', 'novalidate'))
        get('iframe').should(haveAttribute('allowfullscreen', 'allowfullscreen'))
        get('button').should(haveAttribute('formnovalidate', 'formnovalidate'))
        get('audio').should(haveAttribute('autoplay', 'autoplay'))
        get('audio').should(haveAttribute('controls', 'controls'))
        get('audio').should(haveAttribute('loop', 'loop'))
        get('audio').should(haveAttribute('muted', 'muted'))
        get('video').should(haveAttribute('playsinline', 'playsinline'))
        get('track').should(haveAttribute('default', 'default'))
        get('img').should(haveAttribute('ismap', 'ismap'))
        get('ol').should(haveAttribute('reversed', 'reversed'))
        get('template').should(haveAttribute('shadowrootclonable', 'shadowrootclonable'))
        get('template').should(haveAttribute('shadowrootdelegatesfocus', 'shadowrootdelegatesfocus'))
        get('template').should(haveAttribute('shadowrootserializable', 'shadowrootserializable'))

        get('#setToFalse').click()

        get('input:nth-of-type(1)').should(notHaveAttribute('disabled'))
        get('input:nth-of-type(2)').should(notHaveAttribute('checked'))
        get('input:nth-of-type(3)').should(notHaveAttribute('required'))
        get('input:nth-of-type(4)').should(notHaveAttribute('readonly'))
        get('details').should(notHaveAttribute('open'))
        get('select').should(notHaveAttribute('multiple'))
        get('option').should(notHaveAttribute('selected'))
        get('textarea').should(notHaveAttribute('autofocus'))
        get('dl').should(notHaveAttribute('itemscope'))
        get('form').should(notHaveAttribute('novalidate'))
        get('iframe').should(notHaveAttribute('allowfullscreen'))
        get('iframe').should(notHaveAttribute('allowpaymentrequest'))
        get('button').should(notHaveAttribute('formnovalidate'))
        get('audio').should(notHaveAttribute('autoplay'))
        get('audio').should(notHaveAttribute('controls'))
        get('audio').should(notHaveAttribute('loop'))
        get('audio').should(notHaveAttribute('muted'))
        get('video').should(notHaveAttribute('playsinline'))
        get('track').should(notHaveAttribute('default'))
        get('img').should(notHaveAttribute('ismap'))
        get('ol').should(notHaveAttribute('reversed'))
        get('script').should(notHaveAttribute('async'))
        get('script').should(notHaveAttribute('defer'))
        get('script').should(notHaveAttribute('nomodule'))
    }
)

test('boolean empty string attributes are not removed',
    html`
        <div x-data="{}">
            <input x-bind:disabled="''">
        </div>
    `,
    ({ get }) => get('input').should(haveAttribute('disabled', 'disabled'))
)

test('binding supports short syntax',
    html`
        <div x-data="{ foo: 'bar' }">
            <span :class="foo"></span>
        </div>
    `,
    ({ get }) => get('span').should(haveClasses(['bar']))
)

test('checkbox is unchecked by default',
    html`
        <div x-data="{foo: {bar: 'baz'}}">
            <input type="checkbox" x-bind:value="''"></input>
            <input type="checkbox" x-bind:value="'test'"></input>
            <input type="checkbox" x-bind:value="foo.bar"></input>
            <input type="checkbox" x-bind:value="0"></input>
            <input type="checkbox" x-bind:value="10"></input>
        </div>
    `,
    ({ get }) => {
        get('input:nth-of-type(1)').should(notBeChecked())
        get('input:nth-of-type(2)').should(notBeChecked())
        get('input:nth-of-type(3)').should(notBeChecked())
        get('input:nth-of-type(4)').should(notBeChecked())
        get('input:nth-of-type(5)').should(notBeChecked())
    }
)

test('radio is unchecked by default',
    html`
        <div x-data="{foo: {bar: 'baz'}}">
            <input type="radio" x-bind:value="''"></input>
            <input type="radio" x-bind:value="'test'"></input>
            <input type="radio" x-bind:value="foo.bar"></input>
            <input type="radio" x-bind:value="0"></input>
            <input type="radio" x-bind:value="10"></input>
        </div>
    `,
    ({ get }) => {
        get('input:nth-of-type(1)').should(notBeChecked())
        get('input:nth-of-type(2)').should(notBeChecked())
        get('input:nth-of-type(3)').should(notBeChecked())
        get('input:nth-of-type(4)').should(notBeChecked())
        get('input:nth-of-type(5)').should(notBeChecked())
    }
)

test('checkbox values are set correctly',
    html`
        <div x-data="{ stringValue: 'foo', trueValue: true, falseValue: false }">
            <input type="checkbox" name="stringCheckbox" :value="stringValue" />
            <input type="checkbox" name="trueCheckbox" :value="trueValue" />
            <input type="checkbox" name="falseCheckbox" :value="falseValue" />
        </div>
    `,
    ({ get }) => {
        get('input:nth-of-type(1)').should(haveValue('foo'))
        get('input:nth-of-type(2)').should(haveValue('on'))
        get('input:nth-of-type(3)').should(haveValue('on'))
    }
)

test('radio values are set correctly',
    html`
        <div x-data="{lists: [{id: 1}, {id: 8}], selectedListID: '8'}">
            <template x-for="list in lists" :key="list.id">
                <input x-model="selectedListID" type="radio" :value="list.id.toString()" :id="'list-' + list.id">
            </template>
            <input type="radio" id="list-test" value="test" x-model="selectedListID">
        </div>
    `,
    ({ get }) => {
        get('#list-1').should(haveValue('1'))
        get('#list-1').should(notBeChecked())
        get('#list-8').should(haveValue('8'))
        get('#list-8').should(beChecked())
        get('#list-test').should(haveValue('test'))
        get('#list-test').should(notBeChecked())
    }
)

test('.camel modifier correctly sets name of attribute',
    html`
        <div x-data>
            <svg x-bind:view-box.camel="'0 0 42 42'"></svg>
        </div>
    `,
    ({ get }) => get('svg').should(haveAttribute('viewBox', '0 0 42 42'))
)

test('attribute binding names can contain numbers',
    html`
        <svg x-data>
            <line x1="1" y1="2" :x2="3" x-bind:y2="4" />
        </svg>
    `,
    ({ get }) => {
        get('line').should(haveAttribute('x2', '3'))
        get('line').should(haveAttribute('y2', '4'))
    }
)

test('non-string and non-boolean attributes are cast to string when bound to checkbox',
    html`
        <div x-data="{ number: 100, zero: 0, bool: true, nullProp: null }">
            <input type="checkbox" id="number" :value="number">
            <input type="checkbox" id="zero" :value="zero">
            <input type="checkbox" id="boolean" :value="bool">
            <input type="checkbox" id="null" :value="nullProp">
        </div>
    `,
    ({ get }) => {
        get('input:nth-of-type(1)').should(haveValue('100'))
        get('input:nth-of-type(2)').should(haveValue('0'))
        get('input:nth-of-type(3)').should(haveValue('on'))
        get('input:nth-of-type(4)').should(haveValue('on'))
    }
)

test('can bind an object of directives',
    html`
        <script>
            window.modal = function () {
                return {
                    foo: 'bar',
                    trigger: {
                        ['x-on:click']() { this.foo = 'baz' },
                    },
                    dialogue: {
                        ['x-text']() { return this.foo },
                    },
                }
            }
        </script>

        <div x-data="window.modal()">
            <button x-bind="trigger">Toggle</button>

            <span x-bind="dialogue">Modal Body</span>
        </div>
    `,
    ({ get }) => {
        get('span').should(haveText('bar'))
        get('button').click()
        get('span').should(haveText('baz'))
    }
)

test('x-bind object syntax supports normal HTML attributes',
    html`
        <span x-data x-bind="{ foo: 'bar' }"></span>
    `,
    ({ get }) => {
        get('span').should(haveAttribute('foo', 'bar'))
    }
)

test('x-bind object syntax binds normal HTML attribute values literally',
    html`
        <script>
            window.userTitle = 'x" + ($el.dataset.ran = "yes") + "'
        </script>
        <span x-data="{ attrs: { title: window.userTitle } }" x-bind="attrs"></span>
    `,
    ({ get }) => {
        get('span').should(haveAttribute('title', 'x" + ($el.dataset.ran = "yes") + "'))
        get('span').should(notHaveAttribute('data-ran'))
    }
)

test('x-bind object syntax supports normal HTML attributes mixed in with dynamic ones',
    html`
        <span x-data x-bind="{ 'x-bind:bob'() { return 'lob'; }, foo: 'bar', 'x-bind:bab'() { return 'lab' } }"></span>
    `,
    ({ get }) => {
        get('span').should(haveAttribute('foo', 'bar'))
        get('span').should(haveAttribute('bob', 'lob'))
        get('span').should(haveAttribute('bab', 'lab'))
    }
)

test('x-bind object syntax supports x-for',
    html`
        <script>
            window.todos = () => { return {
                todos: ['foo', 'bar'],
                outputForExpression: {
                    ['x-for']: 'todo in todos',
                }
            }}
        </script>
        <div x-data="window.todos()">
            <ul>
                <template x-bind="outputForExpression">
                    <li x-text="todo"></li>
                </template>
            </ul>
        </div>
    `,
    ({ get }) => {
        get('li:nth-of-type(1)').should(haveText('foo'))
        get('li:nth-of-type(2)').should(haveText('bar'))
    }
)

test('x-bind object syntax syntax supports x-transition',
    html`
        <style>
            .transition { transition-property: background-color, border-color, color, fill, stroke; transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); transition-duration: 150ms; }
            .duration-100 { transition-duration: 100ms; }
        </style>
        <script>
            window.transitions = () => { return {
                show: true,
                outputClickExpression: {
                    ['@click']() { this.show = false },
                    ['x-text']() { return 'Click Me' },
                },
                outputTransitionExpression: {
                    ['x-show']() { return this.show },
                    ['x-transition:enter']: 'transition duration-100',
                    ['x-transition:leave']: 'transition duration-100',
                },
            }}
        </script>
        <div x-data="transitions()">
            <button x-bind="outputClickExpression"></button>

            <span x-bind="outputTransitionExpression">thing</span>
        </div>
    `,
    ({ get }) => {
        get('span').should(beVisible())
        get('button').click()
        get('span').should(beVisible())
        get('span').should(beHidden())
    }
)

test('x-bind object syntax event handlers defined as functions receive the event object as their first argument',
    html`
        <script>
            window.data = () => { return {
                button: {
                    ['@click'](event) {
                        this.$refs.span.innerText = event.currentTarget.id
                    }
                }
            }}
        </script>
        <div x-data="window.data()">
            <button x-bind="button" id="bar">click me</button>

            <span x-ref="span">foo</span>
        </div>
    `,
    ({ get }) => {
        get('span').should(haveText('foo'))
        get('button').click()
        get('span').should(haveText('bar'))
    }
)

test('x-bind object syntax event handlers defined as functions receive element bound magics',
    html`
        <script>
            window.data = () => { return {
                button: {
                    ['@click']() {
                        this.$refs.span.innerText = this.$el.id
                    }
                }
            }}
        </script>
        <div x-data="window.data()">
            <button x-bind="button" id="bar">click me</button>

            <span x-ref="span">foo</span>
        </div>
    `,
    ({ get }) => {
        get('span').should(haveText('foo'))
        get('button').click()
        get('span').should(haveText('bar'))
    }
)

test('Can retrieve Alpine bound data with global bound method',
    html`
        <div id="1" x-data foo="bar" x-text="Alpine.bound($el, 'foo')"></div>
        <div id="2" x-data :foo="'bar'" x-text="Alpine.bound($el, 'foo')"></div>
        <div id="3" x-data foo x-text="Alpine.bound($el, 'foo')"></div>
        <div id="4" x-data disabled x-text="Alpine.bound($el, 'disabled')"></div>
        <div id="5" x-data x-text="Alpine.bound($el, 'foo')"></div>
        <div id="6" x-data x-text="Alpine.bound($el, 'foo', 'bar')"></div>
    `,
    ({ get }) => {
        get('#1').should(haveText('bar'))
        get('#2').should(haveText('bar'))
        get('#3').should(haveText('true'))
        get('#4').should(haveText('true'))
        get('#5').should(haveText(''))
        get('#6').should(haveText('bar'))
    }
)

test('Can extract Alpine bound data as a data prop',
    html`
        <div x-data="{ foo: 'bar' }">
            <div id="1" x-data="{ init() { this.$el.textContent = Alpine.extractProp(this.$el, 'foo') }}" :foo="foo"></div>
            <div id="2" x-data="{ init() { this.$el.textContent = Alpine.extractProp(this.$el, 'foo', null, false) }}" :foo="foo"></div>
        </div>
    `,
    ({ get }) => {
        get('#1').should(haveText('bar'))
        get('#1').should(notHaveAttribute('foo'))
        get('#2').should(haveText('bar'))
        get('#2').should(haveAttribute('foo', 'bar'))
    }
)

test('x-bind updates checked attribute and property after user interaction',
    html`
        <div x-data="{ checked: true }">
            <button @click="checked = !checked">toggle</button>
            <input type="checkbox" x-bind:checked="checked" @change="checked = $event.target.checked" />
        </div>
    `,
    ({ get }) => {
        get('input').should(haveAttribute('checked', 'checked'))
        get('input').should(haveProperty('checked', true))
        get('input').click()
        get('input').should(notHaveAttribute('checked'))
        get('input').should(haveProperty('checked', false))
        get('button').click()
        get('input').should(haveAttribute('checked', 'checked'))
        get('input').should(haveProperty('checked', true))
    }
)

test('option element value attribute is set when bound to empty string',
    html`
        <div x-data="{
            options: [
                { value: '', label: 'Empty' },
                { value: 'foo', label: 'Foo' },
                { value: 'bar', label: 'Bar' },
            ]
        }">
            <select>
                <template x-for="option in options" :key="option.label">
                    <option :value="option.value" x-text="option.label"></option>
                </template>
            </select>
        </div>
    `,
    ({ get }) => {
        get('option:nth-of-type(1)').should(haveAttribute('value', ''))
        get('option:nth-of-type(1)').should(haveValue(''))
        get('option:nth-of-type(2)').should(haveAttribute('value', 'foo'))
        get('option:nth-of-type(2)').should(haveValue('foo'))
        get('option:nth-of-type(3)').should(haveAttribute('value', 'bar'))
        get('option:nth-of-type(3)').should(haveValue('bar'))
    }
)

test('option element value attribute is removed when bound value is null or undefined, falling back to text label',
    html`
        <div x-data="{ nullValue: null, undefinedValue: undefined }">
            <select>
                <option :value="nullValue" x-text="'Null Label'"></option>
                <option :value="undefinedValue" x-text="'Undefined Label'"></option>
            </select>
        </div>
    `,
    ({ get }) => {
        get('option:nth-of-type(1)').should(notHaveAttribute('value'))
        get('option:nth-of-type(1)').should(haveValue('Null Label'))
        get('option:nth-of-type(2)').should(notHaveAttribute('value'))
        get('option:nth-of-type(2)').should(haveValue('Undefined Label'))
    }
)

test(':value on a custom element re-syncs when bound object data mutates',
    html`
        <script>
            if (! customElements.get('value-display')) {
                customElements.define('value-display', class extends HTMLElement {
                    get value() { return this._value }
                    set value(v) {
                        this._value = v
                        this.textContent = JSON.stringify(v)
                    }
                })
            }
        </script>

        <div x-data="{ data: [{ label: 'Mon', value: 100 }] }">
            <value-display :value="data"></value-display>

            <button @click="data[0].value = 999">Mutate</button>
        </div>
    `,
    ({ get }) => {
        get('value-display').should(haveText('[{"label":"Mon","value":100}]'))
        get('button').click()
        get('value-display').should(haveText('[{"label":"Mon","value":999}]'))
    }
)
