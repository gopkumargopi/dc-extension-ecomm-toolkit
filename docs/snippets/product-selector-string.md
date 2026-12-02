# Product Selector (string)

## Snippet

Keyword Search or Single-select Category, and store Product ID as string:

```json
{
    "title": "Product Selector (string)",
    "description": "Keyword Search or Single-select Category, and store Product Key as string",
    "type": "string",
    "ui:extension": {
        "name": "ecomm-toolkit",
        "params": {
            "label": "Search By Category",
            "view": "product",
            "data": "product",
            "type": "string",
            "identifier": "product-key"
        }
    }
}
```

## Sample Content

```json
{
    "productSingleString": "pump-30ml"
}
```

Set `identifier` to `variant-key` to store the selected Commercetools Variant Key instead.

## Sample UI

Empty field:

![Sample UI](../../media/product-selector-string.png)

Sample Keyword Search:

![Sample UI](../../media/product-selector-key1.png)

Sample Category Search:

![Sample UI](../../media/product-selector-cat1.png)
