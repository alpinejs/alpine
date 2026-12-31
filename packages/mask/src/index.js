
export default function (Alpine) {
    Alpine.directive('mask', (el, { value, expression }, { effect, evaluateLater, cleanup }) => {
        let templateFn = () => expression
        let lastInputValue = ''
        let undoModelUpdate = () => {}

        queueMicrotask(() => {
            if (['function', 'dynamic'].includes(value)) {
                // This is an x-mask:function directive.

                let evaluator = evaluateLater(expression)

                effect(() => {
                    templateFn = input => {
                        let result

                        // We need to prevent "auto-evaluation" of functions like
                        // x-on expressions do so that we can use them as mask functions.
                        Alpine.dontAutoEvaluateFunctions(() => {
                            evaluator(value => {
                                result = typeof value === 'function' ? value(input) : value
                            }, { scope: {
                                // These are "magics" we'll make available to the x-mask:function:
                                '$input': input,
                                '$money': formatMoney.bind({ el }),
                            }})
                        })

                        return result
                    }

                    // Run on initialize which serves a dual purpose:
                    // - Initializing the mask on the input if it has an initial value.
                    // - Running the template function to set up reactivity, so that
                    //   when a dependency inside it changes, the input re-masks.
                    processInputValue(el, false)
                })
            } else {
                processInputValue(el, false)
            }

            // Override x-model's initial value...
            if (el._x_model) {
                // If the x-model value is the same, don't override it as that will trigger updates...
                if (el._x_model.get() !== el.value) {
                    // If the x-model value is `null` and the input value is an empty
                    // string, don't override it as that will trigger updates...
                    if (!(el._x_model.get() === null && el.value === '')) {
                        el._x_model.set(el.value)
                    }
                }

                let updater = el._x_forceModelUpdate
                let update = (value) => {
                    // If the model value was cleared (e.g. the parent object was
                    // removed), just clear the input — don't format and write back
                    // as that would resurrect the model path with an empty value.
                    if (value === undefined) {
                        lastInputValue = ''
                        return updater(value)
                    }

                    value = String(value)

                    // If the model is only echoing what was just typed, leave the input
                    // alone as formatting it now would move the cursor to the end...
                    if (value === el.value && value === lastInputValue) return

                    let template = templateFn(value)
                    if (template && template !== 'false') {
                        value = formatInput(template, value)
                    }
                    lastInputValue = value
                    updater(value)
                    el._x_model.set(value)
                }

                el._x_forceModelUpdate = update

                undoModelUpdate = () => {
                    if (el._x_forceModelUpdate === update) {
                        el._x_forceModelUpdate = updater
                    }
                }
            }
        })

        const controller = new AbortController()

        cleanup(() => {
            controller.abort()
            undoModelUpdate()
        })

        el.addEventListener('input', () => processInputValue(el), {
            signal: controller.signal,
            // Setting this as a capture phase listener to ensure it runs
            // before wire:model or x-model added as a latent binding...
            capture: true,
        })

        // Don't "restoreCursorPosition" on "blur", because Safari
        // will re-focus the input and cause a focus trap.
        el.addEventListener('blur', () => {
            let valueBeforeBlur = el.value

            processInputValue(el, false)

            // Formatting may have been skipped while deleting, so keep x-model in sync...
            if (el.value !== valueBeforeBlur) el._x_model?.set(el.value)
        }, { signal: controller.signal })

        function processInputValue (el, shouldRestoreCursor = true) {
            let input = el.value

            let template = templateFn(input)

            // If a template value is `falsy`, then don't process the input value
            if(!template || template === 'false') return false

            // If they hit backspace, don't process input.
            if (lastInputValue.length - el.value.length === 1) {
                return lastInputValue = el.value
            }

            let setInput = () => {
                lastInputValue = el.value = formatInput(template,input)
            }

            if (shouldRestoreCursor) {
                // When an input element's value is set, it moves the cursor to the end
                // therefore we need to track, estimate, and restore the cursor after
                // a change was made.
                restoreCursorPosition(el, template, () => {
                    setInput()
                })
            } else {
                setInput()
            }
        }
    }).before('model')
}

export function restoreCursorPosition(el, template, callback) {
    let cursorPosition = el.selectionStart
    let unformattedValue = el.value

    callback()

    let beforeLeftOfCursorBeforeFormatting = unformattedValue.slice(0, cursorPosition)

    let newPosition = formatInput(
            template, beforeLeftOfCursorBeforeFormatting
    ).length

    el.setSelectionRange(newPosition, newPosition)
}

let regexes = {
    '9': /[0-9]/,
    'a': /[a-zA-Z]/,
    '*': /[a-zA-Z0-9]/,
}

export function formatInput(template, input) {
    let templateMark = 0
    let inputMark = 0
    let output = ''

    // Walk the template and input chars simultaneously one by one...
    while (templateMark < template.length && inputMark < input.length) {
        let templateChar = template[templateMark]
        let inputChar = input[inputMark]

        // We've encountered a template placeholder...
        if (templateChar in regexes) {
            // If the input is "allowed" based on the placeholder...
            if (regexes[templateChar].test(inputChar)) {
                output += inputChar

                templateMark++
            }

            inputMark++
        } else { // We've encountered a template literal...
            output += templateChar

            templateMark++

            if (templateChar === input[inputMark]) inputMark++
        }
    }

    return output
}

export function formatMoney(input, delimiter = '.', thousands, precision = 2) {
    if (input === '-') return '-'
    if (/^\D+$/.test(input)) return '9'

    if (thousands === null || thousands === undefined) {
        thousands = delimiter === "," ? "." : ","
    }

    let addThousands = (input, thousands) => {
        let output = ''
        let counter = 0

        for (let i = input.length - 1; i >= 0; i--) {
            if (input[i] === thousands) continue;

            if (counter === 3) {
                output = input[i] + thousands + output
                counter = 0
            } else {
                output = input[i] + output
            }
            counter++
        }

        return output
    }

    let minus = input.startsWith('-') ? '-' : ''
    let strippedInput = input.replaceAll(new RegExp(`[^0-9\\${delimiter}]`, 'g'), '')
    let template = Array.from({ length: strippedInput.split(delimiter)[0].length }).fill('9').join('')

    template = `${minus}${addThousands(template, thousands)}`

    if (precision > 0 && input.includes(delimiter))
        template += `${delimiter}` + '9'.repeat(precision)

    queueMicrotask(() => {
        if (this.el.value.endsWith(delimiter)) return

        if (this.el.value[this.el.selectionStart - 1] === delimiter) {
            this.el.setSelectionRange(this.el.selectionStart - 1, this.el.selectionStart - 1)
        }
    })

    return template
}
