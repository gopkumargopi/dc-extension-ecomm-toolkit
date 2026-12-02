# Product Selector (strings)

## Snippet

Keyword Search or Single-select Category, and store Product IDs as array of string:

```json
{
    "title": "Product Selector (strings)",
    "description": "Keyword Search or Single-select Category, and store Product Keys as array of string",
    "type": "array",
    "items": {
        "type": "string"
    },
    "ui:extension": {
        "name": "ecomm-toolkit",
        "params": {
            "label": "Search By Category",
            "view": "product",
            "data": "product",
            "type": "strings",
            "identifier": "product-key"
        }
    }
}
```

## Sample Content

```json
{
    "productArrayStrings": [
        "pump-30ml",
        "serum-50ml"
    ]
}
```

Set `identifier` to `variant-key` to store the selected Commercetools Variant Keys instead.

## Sample UI

Empty field:

![Sample UI](../../media/product-selector-strings.png)

Sample Keyword Search:

![Sample UI](../../media/product-selector-key2.png)

Sample Category Search:

![Sample UI](../../media/product-selector-cat2.png)
