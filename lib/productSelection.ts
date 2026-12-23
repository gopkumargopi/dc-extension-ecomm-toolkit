import type { IdentifierConfig } from './models/extensionParams'
import type {
    IdentifiedProduct,
    SelectedProduct
} from './models/treeItemData'

type StoredObject = {
    id: string
    variant: string
}

type StoredProductValue = string | string[] | StoredObject | StoredObject[]

const isObjectSelection = (
    value: string | StoredObject
): value is StoredObject =>
    typeof value === 'object' && value !== null

const cleanIdentifier = (
    value: string,
    enforced: boolean
) =>
    enforced ? value.split('/').pop() || '' : value

export const assertScalarVariantSelection = (
    identifier: IdentifierConfig,
    fieldType: string
) => {
    if (
        (fieldType === 'string' || fieldType === 'strings') &&
        identifier.value === 'variant' &&
        identifier.variant === 'id'
    ) {
        throw new Error(
            'Scalar Variant ID values are ambiguous across Products and cannot be saved. ' +
            'Use a Variant key or SKU for a scalar field, or use an object field ' +
            'to retain Product + Variant ID together.'
        )
    }
}

const storedSelections = (
    storedValue: StoredProductValue,
    fieldType: string,
    enforced: boolean
): Array<{ product: string; variant?: string }> => {
    const values: Array<string | StoredObject> =
        Array.isArray(storedValue) ? storedValue : [storedValue]

    return values.map(value => {
        if (isObjectSelection(value)) {
            if (
                fieldType !== 'object' &&
                fieldType !== 'objects'
            ) {
                throw new Error('The saved product selection does not match the configured field type.')
            }
            return {
                product: value.id,
                variant: value.variant
            }
        }

        if (
            fieldType !== 'string' &&
            fieldType !== 'strings'
        ) {
            throw new Error('The saved product selection does not match the configured field type.')
        }
        return {
            product: cleanIdentifier(value, enforced)
        }
    })
}

export const getStoredProductIdentifiers = (
    storedValue: StoredProductValue,
    fieldType: string,
    enforced: boolean
) => storedSelections(storedValue, fieldType, enforced)
    .map(selection => selection.product)

export const hydrateStoredProducts = (
    products: Array<IdentifiedProduct | null>,
    storedValue: StoredProductValue,
    fieldType: string,
    identifier: IdentifierConfig,
    enforced: boolean
): SelectedProduct[] => {
    const selections = storedSelections(storedValue, fieldType, enforced)

    if (products.length !== selections.length) {
        throw new Error(
            'The commerce middleware did not return one exact result for every saved product. ' +
            'Reload the field before reselecting the missing products.'
        )
    }

    return selections.map((selection, index) => {
        const product = products[index]
        if (!product) {
            throw new Error(
                `The saved product "${selection.product}" could not be found. ` +
                'Reselect it and save the content again.'
            )
        }

        let selectedVariant
        if (selection.variant !== undefined) {
            selectedVariant = product.variants.find(
                variant => variant.id === selection.variant
            ) ?? product.variants.find(
                variant =>
                    variant[identifier.variant] === selection.variant ||
                    variant.key === selection.variant ||
                    variant.sku === selection.variant
            )
        } else if (identifier.value === 'variant') {
            selectedVariant = product.variants.find(
                variant => variant[identifier.variant] === selection.product
            )
        } else {
            selectedVariant = product.variants[0]
        }

        if (!selectedVariant) {
            throw new Error(
                `The saved Variant "${selection.variant ?? selection.product}" is missing or ambiguous. ` +
                'Reselect the Product Variant and save the content again.'
            )
        }

        return {
            ...product,
            deleteKey: index,
            selectedVariant
        }
    })
}

export const assertUniqueScalarVariants = (
    products: Array<IdentifiedProduct | null>,
    values: string[],
    identifier: IdentifierConfig
) => {
    for (const value of values) {
        const matches = products.reduce((count, product) => {
            if (!product) {
                return count
            }
            return count + product.variants.filter(
                variant => variant[identifier.variant] === value
            ).length
        }, 0)

        if (matches === 0) {
            throw new Error(
                `The selected Variant "${value}" could not be verified. ` +
                'Reselect it and save the content again.'
            )
        }
        if (matches > 1) {
            throw new Error(
                `The Variant ${identifier.variant} "${value}" is not unique across Products. ` +
                'Use a unique Variant SKU or an object field, then reselect the Variant.'
            )
        }
    }
}
