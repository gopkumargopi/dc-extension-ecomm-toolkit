import type {
    CommerceAPI,
    GetProductsArgs,
    Product
} from '@amplience/dc-integration-middleware'

type GraphQLProductHit = {
    id?: string
    product: Product | null
}

type GraphQLProductResult = {
    total?: number
    results: Array<Product | GraphQLProductHit | null>
}

type ProductResult = Array<Product | null> | GraphQLProductResult

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null

const isNormalizedProduct = (value: unknown): value is Product =>
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    Array.isArray(value.variants)

const invalidProductResult = (): never => {
    throw new Error(
        'The commerce middleware returned an invalid product result. ' +
        'Expected normalized CommerceAPI products or GraphQL product results.'
    )
}

export const normalizeProductResult = (
    result: unknown,
    args: GetProductsArgs
): Array<Product | null> => {
    if (Array.isArray(result)) {
        if (
            result.every(
                product => product === null || isNormalizedProduct(product)
            )
        ) {
            return result
        }
        return invalidProductResult()
    }

    if (
        !isRecord(result) ||
        !Array.isArray(result.results)
    ) {
        return invalidProductResult()
    }

    const products: Array<Product | null> = []
    for (const value of result.results) {
        if (value === null) {
            products.push(null)
            continue
        }
        if (isNormalizedProduct(value)) {
            products.push(value)
            continue
        }
        if (!isRecord(value) || !Object.prototype.hasOwnProperty.call(value, 'product')) {
            invalidProductResult()
        }
        if (value.product === null || isNormalizedProduct(value.product)) {
            products.push(value.product)
            continue
        }
        invalidProductResult()
    }

    if (
        result.total !== undefined &&
        (typeof result.total !== 'number' || !Number.isFinite(result.total))
    ) {
        return invalidProductResult()
    }
    if (typeof result.total === 'number') {
        args.total = result.total
    }

    return products
}

export const adaptCommerceApi = (api: CommerceAPI): CommerceAPI => {
    const adapted = Object.create(api) as CommerceAPI
    const getProducts = api.getProducts.bind(api)

    adapted.getProducts = async (args: GetProductsArgs): Promise<Product[]> =>
        normalizeProductResult(
            await (getProducts as (args: GetProductsArgs) => Promise<ProductResult>)(args),
            args
        ) as Product[]

    return adapted
}
