# Cart API Sample Requests

## 1. GET - Retrieve User Cart
```
GET /api/cart/1
```

**Response:**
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
      "createdAt": "2026-08-11T19:30:00",
      "updatedAt": "2026-08-11T19:30:00"
    }
  ],
  "createdAt": "2026-08-11T19:20:00",
  "updatedAt": "2026-08-11T19:30:00"
}
```

---

## 2. GET - Get or Create Cart for User
```
GET /api/cart/1/or-create
```

**Response:**
```json
{
  "cartId": 1,
  "userId": 1,
  "status": "ACTIVE",
  "items": [],
  "createdAt": "2026-08-11T19:20:00",
  "updatedAt": "2026-08-11T19:20:00"
}
```

---

## 3. POST - Add Item to Cart
```
POST /api/cart/1/items/5?quantity=2
```

**Description:** Add product ID 5 with quantity 2 to cart of user 1

**Response:**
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
      "createdAt": "2026-08-11T19:30:00",
      "updatedAt": "2026-08-11T19:30:00"
    }
  ],
  "createdAt": "2026-08-11T19:20:00",
  "updatedAt": "2026-08-11T19:30:00"
}
```

---

## 4. POST - Add Multiple Items to Cart
```
POST /api/cart/1/items/7?quantity=1
POST /api/cart/1/items/10?quantity=3
POST /api/cart/1/items/15?quantity=5
```

**Response (after adding all):**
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
      "createdAt": "2026-08-11T19:30:00",
      "updatedAt": "2026-08-11T19:30:00"
    },
    {
      "cartItemId": 2,
      "cartId": 1,
      "productId": 7,
      "quantity": 1,
      "unitPrice": 200.00,
      "createdAt": "2026-08-11T19:31:00",
      "updatedAt": "2026-08-11T19:31:00"
    },
    {
      "cartItemId": 3,
      "cartId": 1,
      "productId": 10,
      "quantity": 3,
      "unitPrice": 85.50,
      "createdAt": "2026-08-11T19:32:00",
      "updatedAt": "2026-08-11T19:32:00"
    }
  ],
  "createdAt": "2026-08-11T19:20:00",
  "updatedAt": "2026-08-11T19:32:00"
}
```

---

## 5. PUT - Update Item Quantity in Cart
```
PUT /api/cart/1/items/5?quantity=5
```

**Description:** Update product ID 5 quantity to 5 in user 1's cart

**Response:**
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
      "quantity": 5,
      "unitPrice": 150.00,
      "createdAt": "2026-08-11T19:30:00",
      "updatedAt": "2026-08-11T19:35:00"
    }
  ],
  "createdAt": "2026-08-11T19:20:00",
  "updatedAt": "2026-08-11T19:35:00"
}
```

---

## 6. DELETE - Remove Item from Cart
```
DELETE /api/cart/1/items/5
```

**Description:** Remove product ID 5 from user 1's cart

**Response:**
```json
{
  "cartId": 1,
  "userId": 1,
  "status": "ACTIVE",
  "items": [
    {
      "cartItemId": 2,
      "cartId": 1,
      "productId": 7,
      "quantity": 1,
      "unitPrice": 200.00,
      "createdAt": "2026-08-11T19:31:00",
      "updatedAt": "2026-08-11T19:31:00"
    }
  ],
  "createdAt": "2026-08-11T19:20:00",
  "updatedAt": "2026-08-11T19:36:00"
}
```

---

## 7. DELETE - Clear Entire Cart
```
DELETE /api/cart/1/clear
```

**Description:** Remove all items from user 1's cart

**Response:**
```json
{
  "cartId": 1,
  "userId": 1,
  "status": "ACTIVE",
  "items": [],
  "createdAt": "2026-08-11T19:20:00",
  "updatedAt": "2026-08-11T19:37:00"
}
```

---

## Complete Workflow Example

### Step 1: Create/Get Cart
```
GET /api/cart/1/or-create
```

### Step 2: Add Products
```
POST /api/cart/1/items/5?quantity=2
POST /api/cart/1/items/10?quantity=3
POST /api/cart/1/items/15?quantity=1
```

### Step 3: View Cart
```
GET /api/cart/1
```

### Step 4: Update Quantity
```
PUT /api/cart/1/items/5?quantity=4
```

### Step 5: Remove Item
```
DELETE /api/cart/1/items/10
```

### Step 6: Checkout (Clear Cart)
```
DELETE /api/cart/1/clear
```

---

## Error Responses

### Product Not Found
```json
{
  "error": "Not Found",
  "message": "Product not found with id: 999",
  "timestamp": "2026-08-11T19:40:00",
  "status": 404
}
```

### User Not Found
```json
{
  "error": "Not Found",
  "message": "User not found with id: 999",
  "timestamp": "2026-08-11T19:40:00",
  "status": 404
}
```

### Invalid Quantity
```json
{
  "error": "Bad Request",
  "message": "Quantity must be greater than 0",
  "timestamp": "2026-08-11T19:40:00",
  "status": 400
}
```
