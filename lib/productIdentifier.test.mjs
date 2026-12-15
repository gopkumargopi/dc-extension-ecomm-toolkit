import assert from 'node:assert/strict'
import test from 'node:test'

import {
    defaultIdentifierConfig,
    expectedIdentifierConfig,
    getProductIdentifier,
    getProductValue,
    getVariantIdentifier,
    resolveIdentifierConfig
} from './productIdentifier.ts'

const selectedProduct = {
    id: 'product-id',
    key: 'product-key',
    selectedVariant: {
        id: 'variant-id',
        key: 'variant-key',
        sku: 'variant-sku'
    },
    variants: []
}

test('preserves default identifiers when configuration is omitted', () => {
    assert.deepEqual(resolveIdentifierConfig(), defaultIdentifierConfig)
})

test('normalizes nested object and flat Amplience params identically', () => {
    const expected = {
        value: 'variant',
        product: 'key',
        variant: 'key'
    }

    assert.deepEqual(resolveIdentifierConfig(expected), expected)
    assert.deepEqual(resolveIdentifierConfig(undefined, {
        identifierValue: 'variant',
        productIdentifier: 'key',
        variantIdentifier: 'key'
    }), expected)
    assert.equal(getProductValue(selectedProduct, expected), 'variant-key')
    assert.equal(getProductIdentifier(selectedProduct, expected), 'product-key')
    assert.equal(getVariantIdentifier(selectedProduct, expected), 'variant-key')
})

test('rejects nested JSON strings instead of treating them as configuration', () => {
    assert.throws(
        () => resolveIdentifierConfig('{"value":"product","product":"id","variant":"sku"}'),
        /must be an object, not a JSON string/
    )
})

test('rejects incomplete and extended configurations', () => {
    assert.throws(
        () => resolveIdentifierConfig({ value: 'product', product: 'key' }),
        /missing field "variant"/
    )
    assert.throws(
        () => resolveIdentifierConfig({
            value: 'product',
            product: 'id',
            variant: 'sku',
            fallback: 'id'
        }),
        /unexpected field "fallback"/
    )
    assert.throws(
        () => resolveIdentifierConfig({}),
        /missing fields "value", "product", "variant"/
    )
    assert.throws(
        () => resolveIdentifierConfig(undefined, {
            identifierValue: 'product',
            productIdentifier: 'key'
        }),
        /missing field "variant"/
    )
    assert.throws(
        () => resolveIdentifierConfig({
            value: 'variant',
            product: 'key',
            variant: 'key'
        }, {
            identifierValue: 'product',
            productIdentifier: 'id',
            variantIdentifier: 'sku'
        }),
        /either the nested identifier object or the flat identifier fields/
    )
})

test('rejects non-object and non-string field values', () => {
    assert.throws(
        () => resolveIdentifierConfig(['product', 'id', 'sku']),
        /nested identifier value must be an object/
    )
    assert.throws(
        () => resolveIdentifierConfig({ value: 'product', product: 1, variant: 'sku' }),
        /"product" must be a string/
    )
    assert.throws(
        () => resolveIdentifierConfig(null),
        /nested identifier value must be an object/
    )
})

test('rejects unsupported values and reports the expected configuration', () => {
    assert.throws(
        () => resolveIdentifierConfig({ value: 'product', product: 'uuid', variant: 'sku' }),
        new RegExp(
            `unsupported "product" identifier "uuid"[\\s\\S]*${expectedIdentifierConfig
                .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`
        )
    )
    assert.throws(
        () => resolveIdentifierConfig({ value: 'sku', product: 'id', variant: 'sku' }),
        /unsupported "value" "sku"/
    )
    assert.throws(
        () => resolveIdentifierConfig({ value: 'variant', product: 'id', variant: 'uuid' }),
        /unsupported "variant" identifier "uuid"/
    )
})
