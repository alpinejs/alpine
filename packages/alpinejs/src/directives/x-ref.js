import { closestRoot } from '../lifecycle'
import { directive } from '../directives'

function handler () {}

handler.inline = (el, { expression }, { cleanup }) => {
    let root = closestRoot(el)

    if (! root) return

    if (! root._x_refs) root._x_refs = {}

    root._x_refs[expression] = el

    cleanup(() => {
        // Another element may have taken over this name in the meantime...
        if (root._x_refs[expression] === el) delete root._x_refs[expression]
    })
}

directive('ref', handler)
