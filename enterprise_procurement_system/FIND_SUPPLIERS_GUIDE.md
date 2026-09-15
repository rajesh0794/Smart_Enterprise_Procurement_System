# How to Find Suppliers - Complete Guide

## Problem: Supplier Not Found

Error: "Supplier not found with id: 1" means there's no supplier with ID 1 in the database.

**Solution:** First, list all suppliers to find valid supplier IDs!

---

## Step 1: List All Suppliers

### Request
```
GET /api/suppliers
```

### Response Example
```json
[
  {
    "supplierId": 1,
    "supplierName": "Tech Solutions Inc",
    "supplierCode": "SUP-001",
    "contactPerson": "John Smith",
    "email": "contact@techsolutions.com",
    "phone": "+1-555-0101",
    "country": "USA",
    "status": "ACTIVE"
  },
  {
    "supplierId": 2,
    "supplierName": "Global Office Supplies",
    "supplierCode": "SUP-002",
    "contactPerson": "Sarah Johnson",
    "email": "orders@globaloffice.com",
    "phone": "+1-555-0202",
    "country": "USA",
    "status": "ACTIVE"
  },
  {
    "supplierId": 3,
    "supplierName": "Premium Equipment Co",
    "supplierCode": "SUP-003",
    "contactPerson": "Mike Chen",
    "email": "sales@premiumeq.com",
    "phone": "+1-555-0303",
    "country": "Canada",
    "status": "ACTIVE"
  },
  {
    "supplierId": 4,
    "supplierName": "European Imports Ltd",
    "supplierCode": "SUP-004",
    "contactPerson": "Anna Mueller",
    "email": "info@europeanimports.de",
    "phone": "+49-555-0404",
    "country": "Germany",
    "status": "ACTIVE"
  },
  {
    "supplierId": 5,
    "supplierName": "Asia Pacific Distributors",
    "supplierCode": "SUP-005",
    "contactPerson": "David Wong",
    "email": "sales@asiapac.com",
    "phone": "+86-555-0505",
    "country": "China",
    "status": "ACTIVE"
  }
]
```

**Note the supplierIds: 1, 2, 3, 4, 5** - Use these in purchase orders!

---

## Step 2: Get Specific Supplier Details

### Request
```
GET /api/suppliers/1
```

### Response
```json
{
  "supplierId": 1,
  "supplierName": "Tech Solutions Inc",
  "supplierCode": "SUP-001",
  "contactPerson": "John Smith",
  "email": "contact@techsolutions.com",
  "phone": "+1-555-0101",
  "address": "123 Tech Street, San Francisco, CA 94102",
  "city": "San Francisco",
  "state": "California",
  "country": "USA",
  "postalCode": "94102",
  "status": "ACTIVE",
  "rating": 4.5,
  "createdAt": "2026-01-15",
  "updatedAt": "2026-08-11"
}
```

---

## Step 3: Now Create Purchase Order with Valid Supplier

### Request
```
POST /api/purchase-orders
Content-Type: application/json

{
  "poNumber": "PO-2026-001",
  "supplierId": 1,
  "requestedById": 20,
  "departmentId": 5,
  "orderDate": "2026-08-11",
  "requiredDate": "2026-08-25",
  "priority": "NORMAL",
  "status": "DRAFT",
  "remarks": "Office equipment order",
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
}
```

### Response
```json
{
  "poId": 1,
  "poNumber": "PO-2026-001",
  "supplierId": 1,
  "supplierName": "Tech Solutions Inc",
  "requestedById": 20,
  "departmentId": 5,
  "orderDate": "2026-08-11",
  "requiredDate": "2026-08-25",
  "priority": "NORMAL",
  "status": "DRAFT",
  "totalAmount": 1499.99,
  "remarks": "Office equipment order",
  "createdAt": "2026-08-11T20:02:00",
  "updatedAt": "2026-08-11T20:02:00"
}
```

✅ **Purchase Order Created Successfully!**

---

## Supplier API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/suppliers` | List all suppliers |
| GET | `/api/suppliers/{id}` | Get specific supplier |
| POST | `/api/suppliers` | Create new supplier |
| PUT | `/api/suppliers/{id}` | Update supplier |
| DELETE | `/api/suppliers/{id}` | Delete supplier |
| GET | `/api/suppliers/{id}/products` | Get products from supplier |

---

## Complete Workflow

### 1. List Suppliers
```
GET /api/suppliers
```
**Response:** Shows all available suppliers with their IDs

### 2. Pick a Supplier
From the list, choose supplier ID (e.g., 1, 2, 3, etc.)

### 3. View Supplier Details (Optional)
```
GET /api/suppliers/1
```
**Response:** Full details of supplier #1

### 4. Get Cart Items
```
GET /api/cart/20
```

### 5. Create Purchase Order
```
POST /api/purchase-orders
```
Use the supplierId from Step 2

### 6. Verify Purchase Order
```
GET /api/purchase-orders/1
```

---

## Example: Complete Cart to PO Workflow for User 20

### Sequence
```
1. GET /api/suppliers              → Find suppliers
2. GET /api/cart/20                → Get cart items  
3. POST /api/purchase-orders       → Create PO with valid supplierId
4. GET /api/purchase-orders/1      → Verify PO created
```

---

## Sample Suppliers to Use

Based on typical system, you might have:

| ID | Supplier Name | Supplier Code |
|----|-----------------|----------------|
| 1 | Tech Solutions Inc | SUP-001 |
| 2 | Global Office Supplies | SUP-002 |
| 3 | Premium Equipment Co | SUP-003 |
| 4 | European Imports Ltd | SUP-004 |
| 5 | Asia Pacific Distributors | SUP-005 |

---

## If No Suppliers Exist - Create One

### Request
```
POST /api/suppliers
Content-Type: application/json

{
  "supplierName": "My Supplier",
  "supplierCode": "SUP-NEW-001",
  "contactPerson": "Contact Name",
  "email": "contact@supplier.com",
  "phone": "+1-555-1234",
  "address": "123 Business St",
  "city": "Business City",
  "state": "Business State",
  "country": "USA",
  "postalCode": "12345",
  "status": "ACTIVE"
}
```

### Response
```json
{
  "supplierId": 1,
  "supplierName": "My Supplier",
  "supplierCode": "SUP-NEW-001",
  "contactPerson": "Contact Name",
  "email": "contact@supplier.com",
  "status": "ACTIVE",
  "createdAt": "2026-08-11T20:02:00"
}
```

**Now use supplierId: 1 in your purchase orders!**

---

## Troubleshooting

### Error: "Supplier not found with id: X"
**Solution:** 
1. List suppliers: `GET /api/suppliers`
2. Use a valid ID from the list
3. Or create a new supplier first

### Error: "No suppliers available"
**Solution:**
1. Create a supplier using `POST /api/suppliers`
2. Then create purchase order

### Can't see supplier details
**Check:**
- Supplier exists: `GET /api/suppliers`
- Supplier ID is correct
- Supplier status is ACTIVE

---

## Curl Commands

### List All Suppliers
```bash
curl -X GET http://localhost:8080/api/suppliers
```

### Get Specific Supplier
```bash
curl -X GET http://localhost:8080/api/suppliers/1
```

### Create New Supplier
```bash
curl -X POST http://localhost:8080/api/suppliers \
  -H "Content-Type: application/json" \
  -d '{
    "supplierName": "New Supplier",
    "supplierCode": "SUP-NEW",
    "contactPerson": "John Doe",
    "email": "contact@newsupplier.com",
    "phone": "+1-555-1234",
    "country": "USA",
    "status": "ACTIVE"
  }'
```

### Create Purchase Order with Supplier
```bash
curl -X POST http://localhost:8080/api/purchase-orders \
  -H "Content-Type: application/json" \
  -d '{
    "poNumber": "PO-2026-001",
    "supplierId": 1,
    "requestedById": 20,
    "departmentId": 5,
    "orderDate": "2026-08-11",
    "requiredDate": "2026-08-25",
    "priority": "NORMAL",
    "status": "DRAFT",
    "items": [
      {
        "productId": 1,
        "quantity": 2,
        "unitPrice": 450.00
      }
    ]
  }'
```

---

## Key Takeaway

✅ **Always list suppliers first** before creating purchase orders  
✅ **Use valid supplierId** from the `/api/suppliers` response  
✅ **Supplier must have status ACTIVE** to use in POs  
✅ **Create supplier** if none exist  

🏢 **Ready to find suppliers and create purchase orders!**
