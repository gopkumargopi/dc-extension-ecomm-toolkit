import type {
    IdentifierConfig,
    IdentifierConfigInput,
    FlatIdentifierConfigInput,
    ProductIdentifier,
    VariantIdentifier
} from './models/extensionParams'
import type {
    IdentifiedProduct,
    SelectedProduct
} from './models/treeItemData'

export const defaultIdentifierConfig = {
    value: 'product',
    product: 'id',
    variant: 'sku'
} as const

export const expectedIdentifierConfig =
    '{"identifierValue":"product","productIdentifier":"id","variantIdentifier":"sku"}'

const identifierFields = ['value', 'product', 'variant'] as const

const invalidIdentifierConfig = (reason: string): never => {
    throw new Error(
        `Invalid extension user configuration for "identifier": ${reason} ` +
        'Set identifierValue, productIdentifier, and variantIdentifier ' +
        `together, for example ${expectedIdentifierConfig}.`
    )
}

const validateIdentifierConfig = (
    input: unknown
): IdentifierConfig => {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
        return invalidIdentifierConfig('the nested identifier value must be an object.')
    }

    const config = input as Record<string, unknown>
    const fields = Object.keys(config)
    const missingFields = identifierFields.filter(
        (field) => !Object.prototype.hasOwnProperty.call(config, field)
    )
    const extraFields = fields.filter(
        (field) => !identifierFields.includes(field as typeof identifierFields[number])
    )

    if (missingFields.length > 0) {
        return invalidIdentifierConfig(
            `missing field${missingFields.length === 1 ? '' : 's'} ` +
            `"${missingFields.join('", "')}".`
        )
    }
    if (extraFields.length > 0) {
        return invalidIdentifierConfig(
            `unexpected field${extraFields.length === 1 ? '' : 's'} ` +
            `"${extraFields.join('", "')}".`
        )
    }

    for (const field of identifierFields) {
        if (typeof config[field] !== 'string') {
            return invalidIdentifierConfig(`"${field}" must be a string.`)
        }
    }

    const value = config.value
    const product = config.product
    const variant = config.variant

    if (value !== 'product' && value !== 'variant') {
        return invalidIdentifierConfig(
            `unsupported "value" "${value}"; use "product" or "variant".`
        )
    }
    if (product !== 'id' && product !== 'key') {
        return invalidIdentifierConfig(
            `unsupported "product" identifier "${product}"; use "id" or "key".`
        )
    }
    if (
        variant !== 'id' &&
        variant !== 'key' &&
        variant !== 'sku'
    ) {
        return invalidIdentifierConfig(
            `unsupported "variant" identifier "${variant}"; ` +
            'use "id", "key", or "sku".'
        )
    }

    return { value, product, variant }
}

export const resolveIdentifierConfig = (
    identifier?: IdentifierConfigInput,
    flat: FlatIdentifierConfigInput = {}
): IdentifierConfig => {
    const flatFields = [
        flat.identifierValue,
        flat.productIdentifier,
        flat.variantIdentifier
    ]
    const hasFlatConfig = flatFields.some(value => value !== undefined)

    if (identifier !== undefined && hasFlatConfig) {
        return invalidIdentifierConfig(
            'use either the nested identifier object or the flat identifier fields, not both.'
        )
    }

    if (hasFlatConfig) {
        const config: Record<string, unknown> = {}
        if (flat.identifierValue !== undefined) {
            config.value = flat.identifierValue
        }
        if (flat.productIdentifier !== undefined) {
            config.product = flat.productIdentifier
        }
        if (flat.variantIdentifier !== undefined) {
            config.variant = flat.variantIdentifier
        }
        return validateIdentifierConfig(config)
    }

    if (identifier === undefined) {
        return { ...defaultIdentifierConfig }
    }
    if (typeof identifier === 'string') {
        return invalidIdentifierConfig(
            'the nested identifier value must be an object, not a JSON string.'
        )
    }

    return validateIdentifierConfig(identifier)
}

const readIdentifier = (
    value: IdentifiedProduct | IdentifiedProduct['variants'][number],
    field: ProductIdentifier | VariantIdentifier,
    entity: string
) => {
    const identifier = value[field]
    if (typeof identifier !== 'string' || identifier.length === 0) {
        throw new Error(
            `The selected ${entity} does not provide a "${field}" identifier.`
        )
    }

    return identifier
}

export const getProductValue = (
    product: SelectedProduct,
    identifier?: IdentifierConfigInput
) => {
    const config = resolveIdentifierConfig(identifier)
    return config.value === 'variant'
        ? readIdentifier(product.selectedVariant, config.variant, 'product variant')
        : readIdentifier(product, config.product, 'product')
}

export const getProductIdentifier = (
    product: SelectedProduct,
    identifier?: IdentifierConfigInput
) => readIdentifier(
    product,
    resolveIdentifierConfig(identifier).product,
    'product'
)

export const getVariantIdentifier = (
    product: SelectedProduct,
    identifier?: IdentifierConfigInput
) => readIdentifier(
    product.selectedVariant,
    resolveIdentifierConfig(identifier).variant,
    'product variant'
)
