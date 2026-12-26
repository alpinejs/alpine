import { exist, haveText, html, notExist, test } from '../../utils'

test('can use a x-teleport',
    [html`
        <div x-data="{ count: 1 }" id="a">
            <button @click="count++">Inc</button>

            <template x-teleport="#b">
                <span x-text="count"></span>
            </template>
        </div>

        <div id="b"></div>
    `],
    ({ get }) => {
        get('#b span').should(haveText('1'))
        get('button').click()
        get('#b span').should(haveText('2'))
    },
)

test('can use a x-teleport.append',
    [html`
        <div x-data="{ count: 1 }" id="a">
            <button @click="count++">Inc</button>

            <template x-teleport.append="#b">
                <span x-text="count"></span>
            </template>
        </div>

        <div id="b"></div>
    `],
    ({ get }) => {
        get('#b + span').should(haveText('1'))
        get('button').click()
        get('#b + span').should(haveText('2'))
    },
)

test('can use a x-teleport.prepend',
    [html`
        <div x-data="{ count: 1 }" id="a">
            <button @click="count++">Inc</button>

            <template x-teleport.prepend="#b">
                <span x-text="count"></span>
            </template>
        </div>

        <div id="b"></div>
    `],
    ({ get }) => {
        get('#a + span').should(haveText('1'))
        get('button').click()
        get('#a + span').should(haveText('2'))
    },
)

test('can teleport multiple',
    [html`
        <div x-data="{ count: 1 }" id="a">
            <button @click="count++">Inc</button>

            <template x-teleport="#b">
                <h1 x-text="count"></h1>
            </template>

            <template x-teleport="#b">
                <h2 x-text="count + 1"></h2>
            </template>
        </div>

        <div id="b"></div>
    `],
    ({ get }) => {
        get('#b h1').should(haveText('1'))
        get('#b h2').should(haveText('2'))
        get('button').click()
        get('#b h1').should(haveText('2'))
        get('#b h2').should(haveText('3'))
    },
)

test('teleported targets forward events to teleport source if listeners are attached',
    [html`
        <div x-data="{ count: 1 }" id="a">
            <button @click="count++">Inc</button>

            <template x-teleport="#b" @click="count++">
                <h1 x-text="count"></h1>
            </template>
        </div>

        <div id="b"></div>
    `],
    ({ get }) => {
        get('#b h1').should(haveText('1'))
        get('button').click()
        get('#b h1').should(haveText('2'))
        get('h1').click()
        get('#b h1').should(haveText('3'))
    },
)

test('teleported targets forward events renamed by the camel and dot modifiers',
    [html`
        <div x-data="{ camel: 0, dot: 0 }">
            <template x-teleport="#b" @my-event.camel="camel++" @other-event.dot="dot++">
                <div>
                    <button id="camel" @click="$dispatch('myEvent')">Camel</button>
                    <button id="dot" @click="$dispatch('other.event')">Dot</button>
                </div>
            </template>

            <span id="camel-count" x-text="camel"></span>
            <span id="dot-count" x-text="dot"></span>
        </div>

        <div id="b"></div>
    `],
    ({ get }) => {
        get('#camel').click()
        get('#camel-count').should(haveText('1'))
        get('#dot').click()
        get('#dot-count').should(haveText('1'))
    },
)

test('removing teleport source removes teleported target',
    [html`
        <div x-data="{ count: 1 }" id="a">
            <button @click="$refs.template.remove()">Remove</button>

            <template x-teleport="#b" @click="count++" x-ref="template">
                <h1 x-text="count"></h1>
            </template>
        </div>

        <div id="b"></div>
    `],
    ({ get }) => {
        get('#b h1').should(exist())
        get('button').click()
        get('#b h1').should(notExist())
    },
)

test(
    'immediately cleans up the clone when the original template is removed',
    [
        html`
            <div x-data="{ show: true, shown: 'original' }">
                <span x-text="shown"></span>
                <template x-if="show">
                    <div>
                    <template x-teleport="#target">
                        <button x-data="{ 
                            init() { this.shown = 'cloned' }, 
                            destroy() { this.shown = 'destroyed' }
                        }" @click="show = false">remove</button>
                    </template>
                    </div>
                </template>
                <section id="target"></section>
            </div>
        `,
    ],
    ({ get }) => {
        get('section').should(haveText('remove'));
        get("button").should(exist());
        get('span').should(haveText('cloned'));
        get('button').click();
        get('section').should(haveText(''));
        get('button').should(notExist());
        get('span').should(haveText('destroyed'));
    }
);

test('structural effects retain parent-before-child order through a teleport',
    [html`
        <div x-data="{ user: { items: ['one', 'two'] } }">
            <button @click="user = null">Log out</button>

            <template x-if="user">
                <div>
                    <template x-teleport="#target">
                        <div>
                            <template x-for="item in user.items" :key="item">
                                <span x-text="item"></span>
                            </template>
                        </div>
                    </template>
                </div>
            </template>
        </div>

        <section id="target"></section>
    `],
    ({ get }) => {
        get('#target span').should('have.length', 2)
        get('button').click()
        get('#target span').should(notExist())
    },
)

test('$refs inside teleport can be accessed outside',
    [html`
        <div x-data="{ count: 1 }" id="a">
            <button @click="$refs.count.remove()">Remove</button>

            <template x-teleport="#b">
                <h1 x-text="count" x-ref="count"></h1>
            </template>
        </div>

        <div id="b"></div>
    `],
    ({ get }) => {
        get('#b h1').should(exist())
        get('button').click()
        get('#b h1').should(notExist())
    },
)

test('$root is accessed outside teleport',
    [html`
        <div x-data="{ count: 1 }" id="a">
            <template x-teleport="#b">
                <h1 x-text="$root.id"></h1>
            </template>
        </div>

        <div id="b"></div>
    `],
    ({ get }) => {
        get('#b h1').should(exist())
        get('#b h1').should(haveText('a'))
    },
)

test('$id honors x-id outside teleport',
    [html`
        <div x-data="{ count: 1 }" id="a" x-id="['foo']">
            <h1 x-text="$id('foo')"></h1>

            <template x-teleport="#b">
                <h1 x-text="$id('foo')"></h1>
            </template>
        </div>

        <div id="b"></div>
    `],
    ({ get }) => {
        get('#b h1').should(haveText('foo-1'))
    },
)

test('conditionally added elements get initialised inside teleport',
    [html`
        <div x-data="{ show: false }" id="a">
            <button @click="show = true">Show Teleport Content</button>

            <template x-teleport="#b">
                <div>
                    <template x-if="show" >
                        <p x-text="'Teleport content initialised'">Teleport content waiting</p>
                    </template>
                </div>
            </template>
        </div>

        <div id="b"></div>
    `],
    ({ get }) => {
        get('#b p').should('not.exist')
        get('button').click()
        get('#b p').should('exist').and('have.text', 'Teleport content initialised')
    },
)
