# Commercetools

In order to have this extension point to your Commercetools instance you need specific installation params, instance details and API access. 

[Extension Instalation Params Docs](https://amplience.com/developers/docs/integrations/extensions/register-use/#installation-parameters)

Full details can be seen in the `dc-integration-middleware` project [here](https://github.com/amplience/dc-integration-middleware/blob/main/docs/vendor/commerce/commercetools.md)

## Product Keys

Commercetools Product and Variant Keys are available through the self-hosted
middleware. Set the following instance parameters to store Product Keys:

```json
"identifier": {
    "value": "product",
    "product": "key",
    "variant": "key"
}
```

Set `value` to `variant` for string and string-array fields that should store
the selected Variant Key or SKU. Variant IDs cannot be used as scalar values:
they are only unique within a Product. The extension reports an actionable
reselection error instead of saving an ambiguous Variant ID.

This configuration requires `INTEGRATION_MIDDLEWARE_SERVER=1`; the
Commercetools Key lookup is performed by the server middleware.

Object and object-array fields retain the existing `{ id, variant }` shape.
`id` contains the configured Product ID or Key and `variant` contains the
selected Variant ID. Legacy object Variant values remain reloadable so existing
content does not require an immediate migration.

Keyword and category discovery, plus exact saved-value reload, use the
middleware's GraphQL adapter. The extension accepts its normalized
`CommerceAPI.Product[]` contract and GraphQL result envelope without exposing
GraphQL fields to content or Hub UI consumers. Product Search results are
paginated and ordered by the middleware; the toolkit does not use a REST
fallback.

The Hub installation `codec_params` and `middleware_url` fields remain
unchanged. GraphQL transport, credential profile resolution, secret removal,
and rotation are separate concerns; credential-profile hardening is not part of
this compatibility update.
