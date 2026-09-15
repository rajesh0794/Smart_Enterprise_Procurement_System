# Complete Cart Setup Guide - Create & Add Items

## Step 1: Create/Get User Cart

### Request
```
GET /api/cart/1/or-create
```

### Response
```json
{
  "cartId": 1,
  "userId": 1,
  "status": "ACTIVE",
  "items": [],
  "createdAt": "2026-08-11T19:41:00",
  "updatedAt": "2026-08-11T19:41:00"
}
```

---

## Step 2: Add Items to Cart using JSON Body

### Request 1: Add First Product
```
POST /api/cart/1
Content-Type: application/json

{
  "productId": 5,
  "quantity": 2
}
```

### Response 1
```json
{
  "cartId": 1,
  "userId": 1,
  "status": "ACTIVE",
  "items": [
    {
      "cartItemId": 1,
      "cartId": 1,
      "productId": 5,
      "quantity": 2,
      "unitPrice": 150.00,
      "createdAt": "2026-08-11T19:42:00",
      "updatedAt": "2026-08-11T19:42:00"
    }
  ],
  "createdAt": "2026-08-11T19:41:00",
  "updatedAt": "2026-08-11T19:42:00"
}
```

---

### Request 2: Add Second Product
```
POST /api/cart/1
Content-Type: application/json

{
  "productId": 10,
  "quantity": 3
}
```

### Response 2
```json
{
  "cartId": 1,
  "userId": 1,
  "status": "ACTIVE",
  "items": [
    {
      "cartItemId": 1,
      "cartId": 1,
      "productId": 5,
      "quantity": 2,
      "unitPrice": 150.00,
      "createdAt": "2026-08-11T19:42:00",
      "updatedAt": "2026-08-11T19:42:00"
    },
    {
      "cartItemId": 2,
      "cartId": 1,
      "productId": 10,
      "quantity": 3,
      "unitPrice": 85.50,
      "createdAt": "2026-08-11T19:43:00",
      "updatedAt": "2026-08-11T19:43:00"
    }
  ],
  "createdAt": "2026-08-11T19:41:00",
  "updatedAt": "2026-08-11T19:43:00"
}
```

---

### Request 3: Add Third Product
```
POST /api/cart/1
Content-Type: application/json

{
  "productId": 15,
  "quantity": 1
}
```

### Response 3
```json
{
  "cartId": 1,
  "userId": 1,
  "status": "ACTIVE",
  "items": [
    {
      "cartItemId": 1,
      "cartId": 1,
      "productId": 5,
      "quantity": 2,
      "unitPrice": 150.00,
      "createdAt": "2026-08-11T19:42:00",
      "updatedAt": "2026-08-11T19:42:00"
    },
    {
      "cartItemId": 2,
      "cartId": 1,
      "productId": 10,
      "quantity": 3,
      "unitPrice": 85.50,
      "createdAt": "2026-08-11T19:43:00",
      "updatedAt": "2026-08-11T19:43:00"
    },
    {
      "cartItemId": 3,
      "cartId": 1,
      "productId": 15,
      "quantity": 1,
      "unitPrice": 200.00,
      "createdAt": "2026-08-11T19:44:00",
      "updatedAt": "2026-08-11T19:44:00"
    }
  ],
  "createdAt": "2026-08-11T19:41:00",
  "updatedAt": "2026-08-11T19:44:00"
}
```

---

## Step 3: View Complete Cart

### Request
```
GET /api/cart/1
```

### Response (Same as above with all 3 items)
```json
{
  "cartId": 1,
  "userId": 1,
  "status": "ACTIVE",
  "items": [
    {
      "cartItemId": 1,
      "cartId": 1,
      "productId": 5,
      "quantity": 2,
      "unitPrice": 150.00,
      "createdAt": "2026-08-11T19:42:00",
      "updatedAt": "2026-08-11T19:42:00"
    },
    {
      "cartItemId": 2,
      "cartId": 1,
      "productId": 10,
      "quantity": 3,
      "unitPrice": 85.50,
      "createdAt": "2026-08-11T19:43:00",
      "updatedAt": "2026-08-11T19:43:00"
    },
    {
      "cartItemId": 3,
      "cartId": 1,
      "productId": 15,
      "quantity": 1,
      "unitPrice": 200.00,
      "createdAt": "2026-08-11T19:44:00",
      "updatedAt": "2026-08-11T19:44:00"
    }
  ],
  "createdAt": "2026-08-11T19:41:00",
  "updatedAt": "2026-08-11T19:44:00"
}
```

---

## Alternative Method: Add Items Using Query Parameters

If you prefer query parameters instead of JSON body:

### Request
```
POST /api/cart/1/items/5?quantity=2
```

### Response
```json
{
  "cartId": 1,
  "userId": 1,
  "status": "ACTIVE",
  "items": [
    {
      "cartItemId": 1,
      "cartId": 1,
      "productId": 5,
      "quantity": 2,
      "unitPrice": 150.00,
      "createdAt": "2026-08-11T19:42:00",
      "updatedAt": "2026-08-11T19:42:00"
    }
  ],
  "createdAt": "2026-08-11T19:41:00",
  "updatedAt": "2026-08-11T19:42:00"
}
```

---

## Summary of All Cart Operations

| Method | Endpoint | Purpose | Body |
|--------|----------|---------|------|
| GET | `/api/cart/1/or-create` | Create or get active cart | None |
| GET | `/api/cart/1` | View cart | None |
| POST | `/api/cart/1` | Add item (JSON) | `{"productId": 5, "quantity": 2}` |
| POST | `/api/cart/1/items/5?quantity=2` | Add item (query params) | None |
| PUT | `/api/cart/1/items/5?quantity=4` | Update quantity | None |
| DELETE | `/api/cart/1/items/5` | Remove item | None |
| DELETE | `/api/cart/1/clear` | Clear entire cart | None |

---

## Postman Collection Example

```json
{
  "info": {
    "name": "Cart API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "1. Create/Get Cart",
      "request": {
        "method": "GET",
        "header": [],
        "url": {
          "raw": "http://localhost:8080/api/cart/1/or-create",
          "protocol": "http",
          "host": ["localhost"],
          "port": "8080",
          "path": ["api", "cart", "1", "or-create"]
        }
      }
    },
    {
      "name": "2. Add Product 5",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"productId\": 5,\n  \"quantity\": 2\n}"
        },
        "url": {
          "raw": "http://localhost:8080/api/cart/1",
          "protocol": "http",
          "host": ["localhost"],
          "port": "8080",
          "path": ["api", "cart", "1"]
        }
      }
    },
    {
      "name": "3. Add Product 10",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"productId\": 10,\n  \"quantity\": 3\n}"
        },
        "url": {
          "raw": "http://localhost:8080/api/cart/1",
          "protocol": "http",
          "host": ["localhost"],
          "port": "8080",
          "path": ["api", "cart", "1"]
        }
      }
    },
    {
      "name": "4. View Cart",
      "request": {
        "method": "GET",
        "header": [],
        "url": {
          "raw": "http://localhost:8080/api/cart/1",
          "protocol": "http",
          "host": ["localhost"],
          "port": "8080",
          "path": ["api", "cart", "1"]
        }
      }
    },
    {
      "name": "5. Update Product 5 Quantity to 5",
      "request": {
        "method": "PUT",
        "header": [],
        "url": {
          "raw": "http://localhost:8080/api/cart/1/items/5?quantity=5",
          "protocol": "http",
          "host": ["localhost"],
          "port": "8080",
          "path": ["api", "cart", "1", "items", "5"],
          "query": [
            {
              "key": "quantity",
              "value": "5"
            }
          ]
        }
      }
    },
    {
      "name": "6. Remove Product 10",
      "request": {
        "method": "DELETE",
        "header": [],
        "url": {
          "raw": "http://localhost:8080/api/cart/1/items/10",
          "protocol": "http",
          "host": ["localhost"],
          "port": "8080",
          "path": ["api", "cart", "1", "items", "10"]
        }
      }
    },
    {
      "name": "7. Clear Cart",
      "request": {
        "method": "DELETE",
        "header": [],
        "url": {
          "raw": "http://localhost:8080/api/cart/1/clear",
          "protocol": "http",
          "host": ["localhost"],
          "port": "8080",
          "path": ["api", "cart", "1", "clear"]
        }
      }
    }
  ]
}
```

---

## Key Points

✅ **User ID**: Replace `1` with your actual user ID  
✅ **Product ID**: Replace `5`, `10`, `15` with actual product IDs  
✅ **Quantity**: Default is 1 if not specified  
✅ **JSON Body**: Required for POST to `/api/cart/{userId}`  
✅ **Query Params**: Required for POST to `/api/cart/{userId}/items/{productId}`

Ready to use! 🛒
