let attributesGetter

export function getAttributes(el) {
    if (! attributesGetter) {
        attributesGetter = Object.getOwnPropertyDescriptor(Element.prototype, 'attributes').get
    }

    // A form control named "attributes" shadows the form element's native
    // attributes property, so read it through Element.prototype instead...
    return attributesGetter.call(el)
}
