import assert from 'node:assert/strict'
import test from 'node:test'

import {
    assertScalarVariantSelection,
    assertUniqueScalarVariants,
    getStoredProductIdentifiers,
    hydrateStoredProducts
} from './productSelection.ts'

const identifier = {
    value: 'variant',
    product: 'key',
    variant: 'sku'
}

const first = {
    id: 'product-a-id',
    key: 'product-a',
    variants: [
        { id: '1', key: 'variant-a', sku: 'sku-a' },
        { id: '2', key: 'variant-b', sku: 'sku-b' }
    ]
}

const second = {
    id: 'product-b-id',
    key: 'product-b',
    variants: [
        { id: '1', key: 'variant-a', sku: 'sku-c' }
    ]
}

test('extracts enforced scalar and object Product identifiers without changing shapes', () => {
    assert.deepEqual(
        getStoredProductIdentifiers('https://site/product/sku-a', 'string', true),
        ['sku-a']
    )
    assert.deepEqual(
        getStoredProductIdentifiers([
            { id: 'product-a', variant: '1' },
            { id: 'product-b', variant: '2' }
        ], 'objects', false),
        ['product-a', 'product-b']
    )
})

test('hydrates object matches by Product plus Variant ID', () => {
    const selected = hydrateStoredProducts(
        [second, first],
        [
            { id: 'product-b', variant: '1' },
            { id: 'product-a', variant: '2' }
        ],
        'objects',
        identifier,
        false
    )

    assert.equal(selected[0].selectedVariant.sku, 'sku-c')
    assert.equal(selected[1].selectedVariant.sku, 'sku-b')
})

test('hydrates scalar Variant values and rejects missing exact results', () => {
    const selected = hydrateStoredProducts(
        [first],
        ['sku-a'],
        'strings',
        identifier,
        false
    )

    assert.equal(selected[0].selectedVariant.id, '1')
    assert.throws(
        () => hydrateStoredProducts(
            [first, null],
            ['sku-a', 'missing'],
            'strings',
            identifier,
            false
        ),
        /could not be found/
    )
})

test('keeps legacy object Variant values reloadable while preferring Variant ID', () => {
    const selected = hydrateStoredProducts(
        [first],
        { id: 'product-a', variant: 'sku-b' },
        'object',
        identifier,
        false
    )

    assert.equal(selected[0].selectedVariant.id, '2')
})

test('rejects new scalar Variant ID selections with an actionable error', () => {
    assert.throws(
        () => assertScalarVariantSelection({
            ...identifier,
            variant: 'id'
        }, 'string'),
        /ambiguous.*object field/i
    )
    assert.doesNotThrow(
        () => assertScalarVariantSelection({
            ...identifier,
            variant: 'id'
        }, 'object')
    )
})

test('verifies scalar Variant keys and SKUs are project-unique', () => {
    assert.doesNotThrow(
        () => assertUniqueScalarVariants([first, second], ['sku-a'], identifier)
    )
    assert.throws(
        () => assertUniqueScalarVariants(
            [first, second],
            ['variant-a'],
            { ...identifier, variant: 'key' }
        ),
        /not unique/
    )
})
