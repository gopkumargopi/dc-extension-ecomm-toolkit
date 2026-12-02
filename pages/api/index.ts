import { middleware, CommerceAPI, getCommerceAPI as integrationGetCommerceAPI, Product } from '@amplience/dc-integration-middleware'
import type { NextApiRequest, NextApiResponse } from 'next'

let configuredApi: CommerceAPI
const initCommerceApi = async (config: any) => {
    return configuredApi = configuredApi || await integrationGetCommerceAPI(config)
}

type CommercetoolsVariant = {
    id: number
    key?: string
    sku?: string
    images?: Array<{ url: string }>
}

type CommercetoolsProduct = {
    id: string
    key?: string
    masterVariant: CommercetoolsVariant
    variants: CommercetoolsVariant[]
}

type EnhancedProduct = Product & {
    key?: string
    variants: Array<Product['variants'][number] & { key?: string }>
}

type CommercetoolsApi = CommerceAPI & {
    rest: {
        get: (request: { url: string }) => Promise<{ results?: CommercetoolsProduct[] }>
    }
}

const quoteIdentifiers = (identifiers: string[]) =>
    identifiers.map(identifier => `"${identifier.replaceAll('"', '\\"')}"`).join(',')

const getProductsByIdentifiers = async (
    api: CommercetoolsApi,
    identifiers: string[]
): Promise<CommercetoolsProduct[]> => {
    const uuidIdentifiers = identifiers.filter(identifier =>
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(identifier)
    )
    const filters = [
        `key:${quoteIdentifiers(identifiers)}`,
        `variants.key:${quoteIdentifiers(identifiers)}`
    ]
    if (uuidIdentifiers.length) {
        filters.push(`id:${quoteIdentifiers(uuidIdentifiers)}`)
    }

    const responses = await Promise.all(
        filters.map(filter =>
            api.rest.get({
                url: `/product-projections/search?limit=500&filter=${encodeURIComponent(filter)}`
            })
        )
    )
    const products = new Map<string, CommercetoolsProduct>()

    responses.flatMap(response => response.results || []).forEach(product => {
        products.set(product.id, product)
    })

    const allProducts = Array.from(products.values())
    return identifiers
        .map(identifier => allProducts.find(product =>
            product.id === identifier ||
            product.key === identifier ||
            [product.masterVariant, ...product.variants].some(
                variant => variant.key === identifier || variant.sku === identifier
            )
        ))
        .filter((product): product is CommercetoolsProduct => Boolean(product))
}

const enrichProducts = (
    products: Product[],
    rawProducts: CommercetoolsProduct[],
    identifiers?: string[]
) => {
    const enrichedById = new Map<string, EnhancedProduct | undefined>(
        rawProducts.map(rawProduct => {
            const product = products.find(item => item.id === rawProduct.id)
            if (!product) {
                return [rawProduct.id, undefined] as const
            }

            const rawVariants = [rawProduct.masterVariant, ...rawProduct.variants]
            return [rawProduct.id, {
                ...product,
                key: rawProduct.key,
                variants: rawVariants.map(rawVariant => {
                    const variant = product.variants.find(
                        item => `${item.id}` === `${rawVariant.id}` ||
                            item.sku === rawVariant.sku
                    )
                    return variant
                        ? { ...variant, key: rawVariant.key }
                        : {
                            id: `${rawVariant.id}`,
                            key: rawVariant.key,
                            sku: rawVariant.sku || '',
                            images: rawVariant.images || [],
                            listPrice: '',
                            salePrice: '',
                            attributes: {}
                        }
                })
            }] as const
        })
    )

    if (!identifiers) {
        return products.map(product => enrichedById.get(product.id) || product)
    }

    return identifiers
        .map(identifier => {
            const rawProduct = rawProducts.find(product =>
                product.id === identifier ||
                product.key === identifier ||
                [product.masterVariant, ...product.variants].some(
                    variant => variant.key === identifier || variant.sku === identifier
                )
            )
            return rawProduct ? enrichedById.get(rawProduct.id) : undefined
        })
        .filter((product): product is EnhancedProduct => Boolean(product))
}

const handleCommercetoolsProducts = async (
    req: NextApiRequest,
    res: NextApiResponse
) => {
    const config = req.body || req.query
    const api = await initCommerceApi(config) as CommercetoolsApi
    const identifiers = typeof config.productIds === 'string'
        ? config.productIds.split(',').filter(Boolean)
        : undefined

    if (identifiers) {
        const rawProducts = await getProductsByIdentifiers(api, identifiers)
        const normalizedProducts = rawProducts.length
            ? await api.getProducts({
                ...config,
                productIds: rawProducts.map(product => product.id).join(',')
            })
            : []

        return res.status(200).json({
            result: enrichProducts(normalizedProducts, rawProducts, identifiers)
        })
    }

    const [products, rawProducts] = await Promise.all([
        api.getProducts(config),
        api.getRawProducts(config) as Promise<CommercetoolsProduct[]>
    ])

    return res.status(200).json({
        result: enrichProducts(products, rawProducts),
        pageInfo: {
            pageSize: config.pageSize,
            pageCount: config.pageCount,
            cursor: config.cursor,
            cursorPage: config.cursorPage,
            total: config.total
        }
    })
}

const handler = async (req: NextApiRequest, res: NextApiResponse) => {
    const config = req.body || req.query
    if (
        config.vendor === 'commercetools' &&
        config.operation === 'getProducts' &&
        (req.method === 'GET' || req.method === 'POST')
    ) {
        try {
            return await handleCommercetoolsProducts(req, res)
        } catch (error) {
            return res.status(200).json({
                error: {
                    type: 'Generic',
                    message: error instanceof Error ? error.message : String(error)
                }
            })
        }
    }

    return middleware(req, res)
}

export default handler
export { initCommerceApi }