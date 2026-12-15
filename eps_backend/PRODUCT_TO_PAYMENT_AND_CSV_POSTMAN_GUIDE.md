# Postman Guide: Product to Payment and CSV Download

This guide uses the API running at `http://localhost:8080`. Create a Postman collection and set these collection variables:

| Variable | Example | Purpose |
| --- | --- | --- |
| `baseUrl` | `http://localhost:8080` | API address |
| `userId` | `20` | Active user who requests and pays for the PO |
| `supplierId` | `3` | Supplier for the purchase order |
| `productId` | `7` | Product being bought |
| `quantity` | `2` | Units to add to the cart |

Use **Body > raw > JSON** for all request bodies below. Ensure the selected user and supplier exist before starting. The payment flow is a sandbox only; never submit real payment data.

## 1. Find a product

**GET** `{{baseUrl}}/api/products`

Choose an `ACTIVE` product and set its ID as the `productId` collection variable. Its `price` is used when the cart is created.

To inspect one known product:

**GET** `{{baseUrl}}/api/products/{{productId}}`

If you need to create a product, create it first with a valid category ID:

**POST** `{{baseUrl}}/api/products`

```json
{
  "categoryId": 1,
  "productName": "Postman Demo Product",
  "sku": "POSTMAN-DEMO-001",
  "unit": "each",
  "price": 100.00,
  "status": "ACTIVE"
}
```

On the **Tests** tab, save the returned ID:

```javascript
pm.collectionVariables.set("productId", pm.response.json().productId);
```

## 2. Check the requesting user

**GET** `{{baseUrl}}/api/users/{{userId}}/status`

The response must be `{"status":"ACTIVE"}`. If it is not active, select another user or update the user before continuing.

## 3. Add the product to the cart

**POST** `{{baseUrl}}/api/cart/{{userId}}/items/{{productId}}?quantity={{quantity}}`

No body is required. Save the returned cart ID:

```javascript
pm.test("Cart item was added", () => pm.expect(pm.response.code).to.equal(201));
pm.collectionVariables.set("cartId", pm.response.json().cartId);
```

Use `GET {{baseUrl}}/api/cart/{{userId}}` to review the cart. The response supplies the current cart item unit prices.

## 4. Create the purchase order

Create a unique PO number. You can put this in the request **Pre-request Script**:

```javascript
pm.collectionVariables.set("poNumber", "PO-POSTMAN-" + Date.now());
```

**POST** `{{baseUrl}}/api/purchase-orders`

```json
{
  "poNumber": "{{poNumber}}",
  "supplierId": {{supplierId}},
  "requestedById": {{userId}},
  "cartId": {{cartId}},
  "orderDate": "2026-08-13",
  "expectedDeliveryDate": "2026-08-27",
  "status": "DRAFT",
  "items": [
    {
      "productId": {{productId}},
      "quantity": {{quantity}},
      "unitPrice": 100.00
    }
  ]
}
```

Replace `100.00` with the price returned for the selected product. The server calculates `totalAmount` and `grandTotal` from the supplied items. Save both values:

```javascript
pm.test("Purchase order was created", () => pm.expect(pm.response.code).to.equal(201));
const po = pm.response.json();
pm.collectionVariables.set("purchaseOrderId", po.poId);
pm.collectionVariables.set("paymentAmount", po.grandTotal);
```

## 5. Submit and approve the purchase order

**PATCH** `{{baseUrl}}/api/purchase-orders/{{purchaseOrderId}}/status`

```json
{ "status": "SUBMITTED" }
```

Then send the same request with:

```json
{ "status": "APPROVED" }
```

Check the result at any point:

**GET** `{{baseUrl}}/api/purchase-orders/{{purchaseOrderId}}/status`

The payment API accepts only an `APPROVED` purchase order.

## 6. Create or select an active contract

Create a contract for the same supplier if none exists:

**POST** `{{baseUrl}}/api/contract-managements`

```json
{
  "supplierId": {{supplierId}},
  "contractNumber": "CONTRACT-POSTMAN-001",
  "title": "Postman payment demo contract",
  "startDate": "2026-01-01",
  "endDate": "2026-12-31",
  "contractValue": 100000.00,
  "status": "ACTIVE"
}
```

Save it:

```javascript
pm.collectionVariables.set("contractId", pm.response.json().contractId);
```

Alternatively, verify eligible existing contracts with:

**GET** `{{baseUrl}}/api/payment-gateway/purchase-orders/{{purchaseOrderId}}/contracts`

An eligible contract must be `ACTIVE`, belong to the PO supplier, and contain today within its start/end dates.

## 7. Start and confirm the sandbox payment

Check available methods:

**GET** `{{baseUrl}}/api/payment-gateway/methods`

**POST** `{{baseUrl}}/api/payment-gateway/payments`

```json
{
  "purchaseOrderId": {{purchaseOrderId}},
  "contractId": {{contractId}},
  "initiatedById": {{userId}},
  "paymentMethod": "UPI",
  "amount": {{paymentAmount}}
}
```

The amount must exactly equal the PO's `grandTotal`. Save the transaction ID:

```javascript
pm.test("Payment OTP was created", () => pm.expect(pm.response.code).to.equal(201));
pm.collectionVariables.set("transactionId", pm.response.json().transactionId);
```

Confirm with the sandbox OTP within ten minutes:

**POST** `{{baseUrl}}/api/payment-gateway/payments/{{transactionId}}/confirm-otp`

```json
{ "otp": "123456" }
```

The transaction becomes `SUCCESS` and the PO status becomes `PAID`.

## 8. Download CSV files in Postman

Use **GET** requests in this form:

```text
{{baseUrl}}/api/exports/{dataset}/download
```

Available `{dataset}` values:

- `users`
- `products`
- `suppliers`
- `organizations`
- `carts`
- `purchase-orders`
- `invoices`
- `payments`
- `contracts`

Examples:

```text
GET {{baseUrl}}/api/exports/products/download
GET {{baseUrl}}/api/exports/purchase-orders/download
GET {{baseUrl}}/api/exports/payments/download
```

Postman displays the CSV response as text. To save it locally, click the arrow beside **Send**, select **Send and Download**, and choose a filename. The response includes a `Content-Disposition: attachment` header and the `text/csv` content type.

## Expected status sequence

```text
ACTIVE product -> cart -> DRAFT PO -> SUBMITTED PO -> APPROVED PO
-> PAYMENT_PENDING PO -> PAID PO
```

If the OTP is invalid, the transaction becomes `FAILED` and the PO returns to `APPROVED`, ready for a new payment attempt.
