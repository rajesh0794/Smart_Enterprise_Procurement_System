# Cart Setup for User 20 - Complete Workflow

## Step 1: Get List of Available Products

First, find which products actually exist in the database!

### Request
```
GET /api/products
```

### Response Example
```json
[
  {
    "productId": 1,
    "productName": "Office Chair",
    "sku": "SKU-OC-001",
    "brand": "Herman Miller",
    "price": 450.00,
    "categoryId": 1
  },
  {
    "productId": 2,
    "productName": "Standing Desk",
    "sku": "SKU-SD-001",
    "brand": "Flexispot",
    "price": 599.99,
    "categoryId": 1
  },
  {
    "productId": 3,
    "productName": "Monitor",
    "sku": "SKU-MN-001",
    "brand": "Dell",
    "price": 299.99,
    "categoryId": 2
  },
  {
    "productId": 4,
    "productName": "Keyboard",
    "sku": "SKU-KB-001",
    "brand": "Logitech",
    "price": 89.99,
    "categoryId": 2
  },
  {
    "productId": 5,
    "productName": "Mouse",
    "sku": "SKU-MS-001",
    "brand": "Logitech",
    "price": 49.99,
    "categoryId": 2
  }
]
```

**Note the productIds: 1, 2, 3, 4, 5** - Use these!

---

## Step 2: Create/Get Cart for User 20

### Request
```
GET /api/cart/20/or-create
```

### Response
```json
{
  "cartId": 1,
  "userId": 20,
  "status": "ACTIVE",
  "items": [],
  "createdAt": "2026-08-11T19:54:00",
  "updatedAt": "2026-08-11T19:54:00"
}
```

---

## Step 3: Add Product 1 (Office Chair)

### Request
```
POST /api/cart/20
Content-Type: application/json

{
  "productId": 1,
  "quantity": 2
}
```

### Response
```json
{
  "cartId": 1,
  "userId": 20,
  "status": "ACTIVE",
  "items": [
    {
      "cartItemId": 1,
      "cartId": 1,
      "productId": 1,
      "quantity": 2,
      "unitPrice": 450.00,
      "createdAt": "2026-08-11T19:54:10",
      "updatedAt": "2026-08-11T19:54:10"
    }
  ],
  "createdAt": "2026-08-11T19:54:00",
  "updatedAt": "2026-08-11T19:54:10"
}
```

✅ **Success! Product added to cart**

---

## Step 4: Add Product 2 (Standing Desk)

### Request
```
POST /api/cart/20
Content-Type: application/json

{
  "productId": 2,
  "quantity": 1
}
```

### Response
```json
{
  "cartId": 1,
  "userId": 20,
  "status": "ACTIVE",
  "items": [
    {
      "cartItemId": 1,
      "cartId": 1,
      "productId": 1,
      "quantity": 2,
      "unitPrice": 450.00,
      "createdAt": "2026-08-11T19:54:10",
      "updatedAt": "2026-08-11T19:54:10"
    },
    {
      "cartItemId": 2,
      "cartId": 1,
      "productId": 2,
      "quantity": 1,
      "unitPrice": 599.99,
      "createdAt": "2026-08-11T19:54:20",
      "updatedAt": "2026-08-11T19:54:20"
    }
  ],
  "createdAt": "2026-08-11T19:54:00",
  "updatedAt": "2026-08-11T19:54:20"
}
```

✅ **2 items in cart now!**

---

## Step 5: Add Product 3 (Monitor)

### Request
```
POST /api/cart/20
Content-Type: application/json

{
  "productId": 3,
  "quantity": 3
}
```

### Response
```json
{
  "cartId": 1,
  "userId": 20,
  "status": "ACTIVE",
  "items": [
    {
      "cartItemId": 1,
      "cartId": 1,
      "productId": 1,
      "quantity": 2,
      "unitPrice": 450.00,
      "createdAt": "2026-08-11T19:54:10",
      "updatedAt": "2026-08-11T19:54:10"
    },
    {
      "cartItemId": 2,
      "cartId": 1,
      "productId": 2,
      "quantity": 1,
      "unitPrice": 599.99,
      "createdAt": "2026-08-11T19:54:20",
      "updatedAt": "2026-08-11T19:54:20"
    },
    {
      "cartItemId": 3,
      "cartId": 1,
      "productId": 3,
      "quantity": 3,
      "unitPrice": 299.99,
      "createdAt": "2026-08-11T19:54:30",
      "updatedAt": "2026-08-11T19:54:30"
    }
  ],
  "createdAt": "2026-08-11T19:54:00",
  "updatedAt": "2026-08-11T19:54:30"
}
```

✅ **3 items in cart!**

---

## Step 6: Add Product 4 (Keyboard)

### Request
```
POST /api/cart/20
Content-Type: application/json

{
  "productId": 4,
  "quantity": 2
}
```

### Response
```json
{
  "cartId": 1,
  "userId": 20,
  "status": "ACTIVE",
  "items": [
    {
      "cartItemId": 1,
      "cartId": 1,
      "productId": 1,
      "quantity": 2,
      "unitPrice": 450.00
    },
    {
      "cartItemId": 2,
      "cartId": 1,
      "productId": 2,
      "quantity": 1,
      "unitPrice": 599.99
    },
    {
      "cartItemId": 3,
      "cartId": 1,
      "productId": 3,
      "quantity": 3,
      "unitPrice": 299.99
    },
    {
      "cartItemId": 4,
      "cartId": 1,
      "productId": 4,
      "quantity": 2,
      "unitPrice": 89.99,
      "createdAt": "2026-08-11T19:54:40",
      "updatedAt": "2026-08-11T19:54:40"
    }
  ],
  "createdAt": "2026-08-11T19:54:00",
  "updatedAt": "2026-08-11T19:54:40"
}
```

✅ **4 items in cart!**

---

## Step 7: Add Product 5 (Mouse)

### Request
```
POST /api/cart/20
Content-Type: application/json

{
  "productId": 5,
  "quantity": 5
}
```

### Response
```json
{
  "cartId": 1,
  "userId": 20,
  "status": "ACTIVE",
  "items": [
    {
      "cartItemId": 1,
      "cartId": 1,
      "productId": 1,
      "quantity": 2,
      "unitPrice": 450.00
    },
    {
      "cartItemId": 2,
      "cartId": 1,
      "productId": 2,
      "quantity": 1,
      "unitPrice": 599.99
    },
    {
      "cartItemId": 3,
      "cartId": 1,
      "productId": 3,
      "quantity": 3,
      "unitPrice": 299.99
    },
    {
      "cartItemId": 4,
      "cartId": 1,
      "productId": 4,
      "quantity": 2,
      "unitPrice": 89.99
    },
    {
      "cartItemId": 5,
      "cartId": 1,
      "productId": 5,
      "quantity": 5,
      "unitPrice": 49.99,
      "createdAt": "2026-08-11T19:54:50",
      "updatedAt": "2026-08-11T19:54:50"
    }
  ],
  "createdAt": "2026-08-11T19:54:00",
  "updatedAt": "2026-08-11T19:54:50"
}
```

✅ **5 items in cart - Full cart!**

---

## Step 8: View Complete Cart

### Request
```
GET /api/cart/20
```

### Response (All 5 items)
```json
{
  "cartId": 1,
  "userId": 20,
  "status": "ACTIVE",
  "items": [
    {
      "cartItemId": 1,
      "cartId": 1,
      "productId": 1,
      "quantity": 2,
      "unitPrice": 450.00,
      "createdAt": "2026-08-11T19:54:10",
      "updatedAt": "2026-08-11T19:54:10"
    },
    {
      "cartItemId": 2,
      "cartId": 1,
      "productId": 2,
      "quantity": 1,
      "unitPrice": 599.99,
      "createdAt": "2026-08-11T19:54:20",
      "updatedAt": "2026-08-11T19:54:20"
    },
    {
      "cartItemId": 3,
      "cartId": 1,
      "productId": 3,
      "quantity": 3,
      "unitPrice": 299.99,
      "createdAt": "2026-08-11T19:54:30",
      "updatedAt": "2026-08-11T19:54:30"
    },
    {
      "cartItemId": 4,
      "cartId": 1,
      "productId": 4,
      "quantity": 2,
      "unitPrice": 89.99,
      "createdAt": "2026-08-11T19:54:40",
      "updatedAt": "2026-08-11T19:54:40"
    },
    {
      "cartItemId": 5,
      "cartId": 1,
      "productId": 5,
      "quantity": 5,
      "unitPrice": 49.99,
      "createdAt": "2026-08-11T19:54:50",
      "updatedAt": "2026-08-11T19:54:50"
    }
  ],
  "createdAt": "2026-08-11T19:54:00",
  "updatedAt": "2026-08-11T19:54:50"
}
```

---

## Cart Summary

| Product | Quantity | Unit Price | Total |
|---------|----------|-----------|-------|
| Office Chair | 2 | $450.00 | $900.00 |
| Standing Desk | 1 | $599.99 | $599.99 |
| Monitor | 3 | $299.99 | $899.97 |
| Keyboard | 2 | $89.99 | $179.98 |
| Mouse | 5 | $49.99 | $249.95 |
| | | **TOTAL** | **$3,829.89** |

---

## Cart Management Operations

### Update Quantity (Change Mouse from 5 to 10)
```
PUT /api/cart/20/items/5?quantity=10
```

### Remove Product (Remove Keyboard)
```
DELETE /api/cart/20/items/4
```

### Clear Entire Cart
```
DELETE /api/cart/20/clear
```

---

## Key Points

✅ **Always list products first** to get valid productIds  
✅ **Use userId 20** for all cart operations  
✅ **ProductIds must exist** in the database  
✅ **Quantity must be > 0**  
✅ **Cart is automatically created** on first item add  

🛒 **Your cart is ready to use!**
