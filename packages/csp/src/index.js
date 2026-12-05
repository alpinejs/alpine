/**
 * Alpine CSP Build.
 *
 * Alpine allows you to use JavaScript directly inside your HTML. This is an
 * incredibly powerful features. However, it violates the "unsafe-eval"
 * Content Security Policy. This alternate Alpine build provides a
 * more constrained API for Alpine that is also CSP-friendly...
 */
import Alpine from 'alpinejs/src/alpine'

/**
 * _______________________________________________________
 * The Evaluator
 * -------------------------------------------------------
 *
 * By default, Alpine's evaluator "eval"-like utilities to
 * interpret strings as runtime JS. We're going to use
 * a more CSP-friendly evaluator for this instead.
 */
import { cspEvaluator, cspRawEvaluator } from './evaluator'

Alpine.setEvaluator(cspEvaluator)
Alpine.setRawEvaluator(cspRawEvaluator)

/**
 * The rest of this file bootstraps Alpine the way it is
 * normally bootstrapped in the default build. We will
 * set and define it's directives, magics, etc...
 */
import { reactive, effect, stop, toRaw } from '@vue/reactivity'

Alpine.setReactivityEngine({
    reactive,
    // Since Vue 3.2, the scheduler is called with no arguments, so we wrap
    // the effect to hand Alpine's scheduler the runner it expects to queue.
    effect: (callback, options = {}) => {
        let runner

        runner = effect(callback, {
            scheduler: () => {
                // Defensively preserve Vue 3.1's behavior if an engine ever
                // schedules during its initial run, before returning a runner.
                if (! runner) return

                options.scheduler ? options.scheduler(runner) : runner()
            },
        })

        return runner
    },
    release: stop,
    raw: toRaw,
})

import 'alpinejs/src/magics/index'
import 'alpinejs/src/directives/index'

/**
 * The `x-html` directive needs to be disabled here
 * because it is not CSP friendly. To disable it,
 * we'll override it with noop implementation.
 */
import './directives/x-html'

export default Alpine
