import assert from 'node:assert/strict'
import test from 'node:test'

import {
    adaptCommerceApi,
    normalizeProductResult
} from './commerceApiAdapter.ts'

const product = {
    id: 'product-id',
    key: 'product-key',
    name: 'Product',
    slug: 'product',
    categories: [],
    variants: [{
        id: '1',
        key: 'variant-key',
        sku: 'variant-sku'
    }]
}

test('preserves legacy normalized product arrays and null positions', () => {
    const args = {}
    const result = [product, null, product]

    assert.equal(normalizeProductResult(result, args), result)
})

test('adapts GraphQL Product Search hits into the CommerceAPI product array', () => {
    const args = {}
    const result = normalizeProductResult({
        total: 2,
        results: [
            { id: product.id, product },
            { id: 'second-id', product: null }
        ]
    }, args)

    assert.deepEqual(result, [product, null])
    assert.equal(args.total, 2)
})

test('preserves pagination arguments written by the middleware adapter', async () => {
    const api = {
        getProducts: async args => {
            args.pageNum = 3
            return {
                total: 37,
                results: [{ id: product.id, product }]
            }
        },
        marker: true
    }
    const args = { pageNum: 0 }
    const adapted = adaptCommerceApi(api)

    assert.deepEqual(await adapted.getProducts(args), [product])
    assert.equal(args.pageNum, 3)
    assert.equal(args.total, 37)
    assert.equal(adapted.marker, true)
})

test('rejects raw or malformed GraphQL products instead of leaking their shape', () => {
    assert.throws(
        () => normalizeProductResult({
            total: 1,
            results: [{
                id: product.id,
                product: {
                    id: product.id,
                    masterData: { current: {} }
                }
            }]
        }, {}),
        /invalid product result/
    )
})

test('rejects invalid GraphQL totals', () => {
    assert.throws(
        () => normalizeProductResult({
            total: 'many',
            results: [{ id: product.id, product }]
        }, {}),
        /invalid product result/
    )
})
