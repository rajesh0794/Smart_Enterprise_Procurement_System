# Postman: Cart to Purchase Order to Payment

Import [EPS_Cart_To_Payment.postman_collection.json](EPS_Cart_To_Payment.postman_collection.json) into Postman, then run its requests in order.

The collection is configured for your current database: `userId = 20`, `supplierId = 3` (`SUP-DELL`), and product IDs `7`, `8`, and `9`. Before running it, confirm those records exist with the first three GET requests. Change the collection variables if your database uses different IDs.

## Import and configuration

1. Open Postman and click **Import**.
2. Select `EPS_Cart_To_Payment.postman_collection.json` from this project.
3. Open the collection variables and set `baseUrl` to `http://localhost:8080` if necessary.
4. Start the Spring Boot application. The first startup applies Flyway migrations V9 and V10.

## Complete flow

1. **Check required IDs** validates user 20, supplier 1, and products 1–3.
2. **Cart** creates/retrieves user 20's cart and adds the three products. The returned `cartId` is saved automatically.
3. **Purchase order** creates a DRAFT PO using the cart. It saves the returned `purchaseOrderId` and calculates the total from the items: `2850.00`. You can also look up or update a PO using the unique `poNumber`.
4. **Approval** changes the PO from DRAFT to SUBMITTED and then APPROVED. Only an APPROVED PO can start payment.
5. **Contract** creates an active supplier contract and saves its `contractId`. The date range includes the current date.
6. **Payment** lists available methods and eligible contracts, starts a UPI payment, and saves the `transactionId`.
7. **OTP confirmation** uses sandbox OTP `123456`, which completes the payment and changes the PO status to `PAID`.
8. **Notification** creates a database notification for user 20 and calls the email sender. Check the application log for email delivery; the notification is still stored if SMTP fails.
9. **CSV downloads** returns CSV attachments for all core datasets.

## Important request bodies

Create PO:

```json
{
  "poNumber": "PO-POSTMAN-<unique-number>",
  "supplierId": 3,
  "requestedById": 20,
  "cartId": "{{cartId}}",
  "orderDate": "2026-08-12",
  "requiredDate": "2026-08-25",
  "status": "DRAFT",
  "items": [
    { "productId": 7, "quantity": 2, "unitPrice": 850.00 },
    { "productId": 8, "quantity": 1, "unitPrice": 220.00 },
    { "productId": 9, "quantity": 3, "unitPrice": 310.00 }
  ]
}
```

Start payment:

```json
{
  "purchaseOrderId": "{{purchaseOrderId}}",
  "contractId": "{{contractId}}",
  "initiatedById": 20,
  "paymentMethod": "UPI",
  "amount": 2850.00
}
```

Confirm payment:

```json
{ "otp": "123456" }
```

## Notes

- `CARD`, `NET_BANKING`, and `UPI` are supported payment methods.
- The gateway is a sandbox implementation. Do not use it for real banking data or real payments.
- A wrong or expired OTP marks the gateway transaction `FAILED`; the PO returns to `APPROVED`, so a new payment can be started.
- A payment amount must exactly match the PO grand total.
- To find a PO when you do not know its numeric ID: `GET /api/purchase-orders/by-number/{poNumber}`.
- To submit/approve a PO by PO number: `POST /api/purchase-orders/by-number/{poNumber}/status` with `{ "status": "SUBMITTED" }` or `{ "status": "APPROVED" }`.
- CSV endpoints are `GET /api/exports/{dataset}/download`; available datasets are `users`, `products`, `suppliers`, `organizations`, `carts`, `purchase-orders`, `invoices`, `payments`, and `contracts`.
