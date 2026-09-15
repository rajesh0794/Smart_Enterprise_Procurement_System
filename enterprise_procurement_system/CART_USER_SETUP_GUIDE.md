# Cart Workflow - User Creation & Cart Management

## Issue: User Not Found

The error "User not found with id: 1" means there's no user with ID 1 in the database. You need to create a user first!

---

## Step 1: Create a User

First, you need to create a user in the system.

### Check if Users Endpoint Exists
```
GET /api/users
```

If this doesn't work, you may need to create users through a different endpoint. Common endpoints:
- `POST /api/users` - Create user
- `POST /api/auth/register` - Register user
- `POST /api/organization/users` - Create user under organization

---

## Step 2: Register User (Using Auth Endpoint)

### Request
```
POST /api/auth/register
Content-Type: application/json

{
  "username": "john.doe",
  "email": "john.doe@company.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe"
}
```

### Response
```json
{
  "success": true,
  "message": "User registered successfully",
  "userId": 1,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Note the userId: 1** - Use this for cart operations!

---

## Step 3: Find Existing User ID

If users already exist in the database, find their IDs:

### Request
```
GET /api/users
```

or

```
GET /api/organization/users
```

### Response (Example)
```json
[
  {
    "userId": 1,
    "username": "admin",
    "firstName": "Admin",
    "lastName": "User",
    "email": "admin@company.com"
  },
  {
    "userId": 2,
    "username": "john.doe",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@company.com"
  }
]
```

**Use one of these userId values (e.g., 1 or 2)**

---

## Step 4: Create Cart and Add Items

Now use the correct userId from above!

### Create Cart
```
GET /api/cart/1/or-create
```

### Add Item to Cart
```
POST /api/cart/1
Content-Type: application/json

{
  "productId": 5,
  "quantity": 2
}
```

---

## Complete Workflow Example

### 1. Register New User
```
POST /api/auth/register
Content-Type: application/json

{
  "username": "procurement.user",
  "email": "procurement@company.com",
  "password": "ProcurePass123!",
  "firstName": "Procurement",
  "lastName": "Manager"
}
```

**Response: userId = 1**

### 2. Create Cart
```
GET /api/cart/1/or-create
```

**Response: cartId = 1**

### 3. Add Product 1
```
POST /api/cart/1
Content-Type: application/json

{
  "productId": 1,
  "quantity": 5
}
```

### 4. Add Product 2
```
POST /api/cart/1
Content-Type: application/json

{
  "productId": 2,
  "quantity": 3
}
```

### 5. View Cart
```
GET /api/cart/1
```

### 6. Update Product Quantity
```
PUT /api/cart/1/items/1?quantity=10
```

### 7. Remove Product
```
DELETE /api/cart/1/items/2
```

### 8. Clear Cart
```
DELETE /api/cart/1/clear
```

---

## Database Query to Find Existing Users

If you have database access, run:

### PostgreSQL
```sql
SELECT user_id, employee_code, first_name, last_name, email 
FROM "user" 
LIMIT 10;
```

Then use one of these `user_id` values in cart requests.

---

## Common User Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/auth/register` | Register new user |
| GET | `/api/users` | List all users |
| GET | `/api/users/{id}` | Get specific user |
| PUT | `/api/users/{id}` | Update user |
| DELETE | `/api/users/{id}` | Delete user |

---

## Troubleshooting

✅ **If you get "User not found":**
- Create a user first using registration
- Or list users to find existing IDs
- Then use that userId in cart endpoints

✅ **If you get "Product not found":**
- Make sure the productId exists in the product table
- List products: `GET /api/products`

✅ **If you get "Unauthorized":**
- Check the status code (401 = authentication issue, 403 = authorization issue)
- Make sure you're using valid userId and productId

---

## Sample Curl Commands

### 1. Register User
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "Test123!",
    "firstName": "Test",
    "lastName": "User"
  }'
```

### 2. Get or Create Cart
```bash
curl -X GET http://localhost:8080/api/cart/1/or-create
```

### 3. Add Item to Cart
```bash
curl -X POST http://localhost:8080/api/cart/1 \
  -H "Content-Type: application/json" \
  -d '{
    "productId": 5,
    "quantity": 2
  }'
```

### 4. View Cart
```bash
curl -X GET http://localhost:8080/api/cart/1
```

---

## Next Steps

1. **Create a user** or find an existing user ID
2. **Use that userId** in all cart operations
3. **Make sure productIds exist** in the database
4. Then cart operations will work! ✅
