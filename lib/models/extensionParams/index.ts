import type { CommerceCodec } from "@amplience/dc-integration-middleware";

export type ProductIdentifier = 'id' | 'key'
export type VariantIdentifier = 'id' | 'key' | 'sku'

export type IdentifierConfig = {
    value: 'product' | 'variant'
    product: ProductIdentifier
    variant: VariantIdentifier
}

export type IdentifierConfigInput = Partial<IdentifierConfig> | string

export type FlatIdentifierConfigInput = Pick<
    InstanceParams,
    'identifierValue' | 'productIdentifier' | 'variantIdentifier'
>

export interface ExtParameters {
    instance: InstanceParams;
    installation: CommerceCodec
}

export type InstanceParams = {
    label: string
    view: string
    data: string
    type: string
    identifier?: IdentifierConfigInput
    identifierValue?: IdentifierConfig['value']
    productIdentifier?: ProductIdentifier
    variantIdentifier?: VariantIdentifier
}

export interface FieldModel {
    title: string;
    type: string;
    control: string;
    format: string;
    minLength: number;
    maxLength: number;
}