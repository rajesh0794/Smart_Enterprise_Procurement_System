# Convert Cart to Purchase Order - User 20 Complete Workflow

## Overview

**Cart** = Temporary shopping list  
**Purchase Order** = Formal procurement request to suppliers

---

## Step 1: Get Cart for User 20

### Request
```
GET /api/cart/20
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
    }
  ],
  "createdAt": "2026-08-11T19:54:00",
  "updatedAt": "2026-08-11T19:54:50"
}
```

**Now convert this to Purchase Order!**

---

## Step 2: Create Purchase Order from Cart

### Request
```
POST /api/purchase-orders
Content-Type: application/json

{
  "poNumber": "PO-2026-001",
  "supplierId": 20,
  "requestedById": 20,
  "departmentId": 5,
  "orderDate": "2026-08-11",
  "requiredDate": "2026-08-25",
  "priority": "NORMAL",
  "status": "DRAFT",
  "remarks": "Converted from cart",
  "items": [
    {
      "productId": 1,
      "quantity": 2,
      "unitPrice": 450.00
    },
    {
      "productId": 2,
      "quantity": 1,
      "unitPrice": 599.99
    },
    {
      "productId": 3,
      "quantity": 3,
      "unitPrice": 299.99
    }
  ]
}
```

### Response
```json
{
  "poId": 1,
  "poNumber": "PO-2026-001",
  "supplierId": 1,
  "requestedById": 20,
  "departmentId": 5,
  "orderDate": "2026-08-11",
  "requiredDate": "2026-08-25",
  "priority": "NORMAL",
  "status": "DRAFT",
  "remarks": "Converted from cart",
  "totalAmount": 3829.89,
  "createdAt": "2026-08-11T19:59:00",
  "updatedAt": "2026-08-11T19:59:00"
}
```

✅ **Purchase Order Created!**

---

## Step 3: Verify Purchase Order Created

### Request
```
GET /api/purchase-orders/1
```

### Response
```json
{
  "poId": 1,
  "poNumber": "PO-2026-001",
  "supplierId": 1,
  "requestedById": 20,
  "departmentId": 5,
  "orderDate": "2026-08-11",
  "requiredDate": "2026-08-25",
  "priority": "NORMAL",
  "status": "DRAFT",
  "remarks": "Converted from cart",
  "totalAmount": 3829.89,
  "createdAt": "2026-08-11T19:59:00",
  "updatedAt": "2026-08-11T19:59:00"
}
```

---

## Step 4: Get PO Line Items

### Request
```
GET /api/purchase-orders/1/items
```

### Response
```json
[
  {
    "poItemId": 1,
    "poId": 1,
    "productId": 1,
    "quantity": 2,
    "unitPrice": 450.00,
    "lineTotal": 900.00
  },
  {
    "poItemId": 2,
    "poId": 1,
    "productId": 2,
    "quantity": 1,
    "unitPrice": 599.99,
    "lineTotal": 599.99
  },
  {
    "poItemId": 3,
    "poId": 1,
    "productId": 3,
    "quantity": 3,
    "unitPrice": 299.99,
    "lineTotal": 899.97
  }
]
```

---

## Step 5: Clear Cart After Conversion (Optional)

Once you've converted cart to PO, clear the cart:

### Request
```
DELETE /api/cart/20/clear
```

### Response
```json
{
  "cartId": 1,
  "userId": 20,
  "status": "ACTIVE",
  "items": [],
  "createdAt": "2026-08-11T19:54:00",
  "updatedAt": "2026-08-11T20:00:00"
}
```

✅ **Cart cleared - ready for new shopping!**

---

## Complete Workflow - Cart to Purchase Order

### Sequence
```
1. GET /api/cart/20                           → Get cart items
2. POST /api/purchase-orders                  → Create PO from cart
3. GET /api/purchase-orders/1                 → Verify PO
4. GET /api/purchase-orders/1/items           → View PO items
5. DELETE /api/cart/20/clear                  → Clear cart
```

---

## Purchase Order API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/purchase-orders` | List all POs |
| GET | `/api/purchase-orders/{id}` | Get specific PO |
| POST | `/api/purchase-orders` | Create new PO |
| PUT | `/api/purchase-orders/{id}` | Update PO |
| DELETE | `/api/purchase-orders/{id}` | Delete PO |
| GET | `/api/purchase-orders/{id}/items` | Get PO items |
| POST | `/api/purchase-orders/{id}/items` | Add item to PO |

---

## Required Fields for Purchase Order

```json
{
  "poNumber": "PO-2026-001",          // Unique PO number
  "supplierId": 1,                     // Which supplier
  "requestedById": 20,                 // Who requested (User 20)
  "departmentId": 5,                   // Which department
  "orderDate": "2026-08-11",           // Order date
  "requiredDate": "2026-08-25",        // When needed
  "priority": "NORMAL",                // NORMAL, HIGH, URGENT
  "status": "DRAFT",                   // DRAFT, APPROVED, SENT, RECEIVED
  "remarks": "Optional notes",         // Optional
  "items": [                           // Line items from cart
    {
      "productId": 1,
      "quantity": 2,
      "unitPrice": 450.00
    }
  ]
}
```

---

## Example: Full Cart to PO Conversion

### Step 1: Check Cart
```
GET /api/cart/20
```

Response shows 5 items:
- Product 1: Qty 2 @ $450 = $900
- Product 2: Qty 1 @ $599.99 = $599.99
- Product 3: Qty 3 @ $299.99 = $899.97
- Product 4: Qty 2 @ $89.99 = $179.98
- Product 5: Qty 5 @ $49.99 = $249.95
- **Total: $3,829.89**

### Step 2: Create Purchase Order
```
POST /api/purchase-orders
Content-Type: application/json

{
  "poNumber": "PO-2026-AUG-001",
  "supplierId": 1,
  "requestedById": 20,
  "departmentId": 5,
  "orderDate": "2026-08-11",
  "requiredDate": "2026-08-25",
  "priority": "HIGH",
  "status": "DRAFT",
  "remarks": "Office equipment order from cart conversion",
  "items": [
    {
      "productId": 1,
      "quantity": 2,
      "unitPrice": 450.00
    },
    {
      "productId": 2,
      "quantity": 1,
      "unitPrice": 599.99
    },
    {
      "productId": 3,
      "quantity": 3,
      "unitPrice": 299.99
    },
    {
      "productId": 4,
      "quantity": 2,
      "unitPrice": 89.99
    },
    {
      "productId": 5,
      "quantity": 5,
      "unitPrice": 49.99
    }
  ]
}
```

### Step 3: Response
```json
{
  "poId": 1,
  "poNumber": "PO-2026-AUG-001",
  "supplierId": 1,
  "requestedById": 20,
  "departmentId": 5,
  "orderDate": "2026-08-11",
  "requiredDate": "2026-08-25",
  "priority": "HIGH",
  "status": "DRAFT",
  "totalAmount": 3829.89,
  "remarks": "Office equipment order from cart conversion",
  "createdAt": "2026-08-11T20:00:00",
  "updatedAt": "2026-08-11T20:00:00"
}
```

✅ **Purchase Order PO-2026-AUG-001 Created!**

### Step 4: View PO Details
```
GET /api/purchase-orders/1
```

### Step 5: Clear Cart
```
DELETE /api/cart/20/clear
```

---

## Purchase Order Statuses

| Status | Meaning |
|--------|---------|
| DRAFT | Work in progress |
| APPROVED | Approved by management |
| SENT | Sent to supplier |
| CONFIRMED | Supplier confirmed |
| RECEIVED | Goods received |
| CLOSED | Order complete |
| CANCELLED | Order cancelled |

---

## Update PO Status

### Request
```
PUT /api/purchase-orders/1
Content-Type: application/json

{
  "status": "APPROVED",
  "remarks": "Approved by procurement manager"
}
```

### Response
```json
{
  "poId": 1,
  "poNumber": "PO-2026-AUG-001",
  "status": "APPROVED",
  "remarks": "Approved by procurement manager",
  "updatedAt": "2026-08-11T20:05:00"
}
```

---

## Curl Commands

### Create PO from Cart
```bash
curl -X POST http://localhost:8080/api/purchase-orders \
  -H "Content-Type: application/json" \
  -d '{
    "poNumber": "PO-2026-AUG-001",
    "supplierId": 1,
    "requestedById": 20,
    "departmentId": 5,
    "orderDate": "2026-08-11",
    "requiredDate": "2026-08-25",
    "priority": "HIGH",
    "status": "DRAFT",
    "remarks": "From cart",
    "items": [
      {
        "productId": 1,
        "quantity": 2,
        "unitPrice": 450.00
      },
      {
        "productId": 2,
        "quantity": 1,
        "unitPrice": 599.99
      }
    ]
  }'
```

### Get PO
```bash
curl -X GET http://localhost:8080/api/purchase-orders/1
```

### Update PO Status
```bash
curl -X PUT http://localhost:8080/api/purchase-orders/1 \
  -H "Content-Type: application/json" \
  -d '{
    "status": "APPROVED"
  }'
```

### Clear Cart
```bash
curl -X DELETE http://localhost:8080/api/cart/20/clear
```

---

## Summary

✅ **Cart** → Temporary shopping cart  
✅ **Purchase Order** → Formal procurement document  
✅ **Convert** → Take cart items and create PO  
✅ **User 20** → All items belong to user 20  
✅ **Clear Cart** → After conversion, clear for next purchase  

🛒 **Ready to create purchase orders from carts!**
