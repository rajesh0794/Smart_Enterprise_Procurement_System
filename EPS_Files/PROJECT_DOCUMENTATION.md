# Smart Enterprise Procurement System (EPS) — Complete Project Documentation

## 1. Project Overview

The **Smart Enterprise Procurement System (EPS)** is a full-stack, role-based enterprise procurement and purchase order management platform. It manages the end-to-end procurement lifecycle across three primary user roles:

- **Employee (`EMPLOYEE`):** Browse the verified product catalog, raise purchase requisitions with fixed category/supplier matching and auto-calculated totals, track multi-tier approval status, and export requisition records.
- **Administrator (`ADMIN`):** Monitor executive spend analytics, verify catalog products, review and approve/reject purchase requisitions, manage purchase orders and supplier bank/UPI master data, authorize vendor payouts via a 4-digit MPIN/OTP payment gateway, and export 8 operational CSV datasets.
- **Supplier (`SUPPLIER`):** Log into the supplier portal, inspect allocated purchase orders and settlement history, update live shipment carrier/AWB tracking milestones (`ACCEPTED` through `DELIVERED`), and add products to the vendor catalog.

---

## 2. Technology Stack

### Backend (`eps_backend`)
- **Language & Runtime:** Java `21` (OpenJDK `21.0.13.1`)
- **Framework:** Spring Boot `3.5.4` (`spring-boot-starter-web`, `spring-boot-starter-data-jpa`, `spring-boot-starter-validation`, `spring-boot-starter-mail`, `spring-boot-devtools`, `spring-boot-starter-test`)
- **Database & Migrations:** PostgreSQL (`org.postgresql:postgresql` `42.7.7`), Hibernate ORM, Flyway (`org.flywaydb:flyway-database-postgresql`)
- **Utilities:** Lombok, `javax.mail` (`1.6.2`)
- **Build Tool:** Apache Maven (`3.9.16`)

### Frontend (`eps_frontend`)
- **Framework & Build:** React `19.2.8`, Vite `8.2.2`, `@vitejs/plugin-react` `6.1.0`
- **Routing & HTTP:** `react-router-dom` `7.18.2`, `axios` `1.19.0`
- **UI & Effects:** `lucide-react` `1.34.0`, `canvas-confetti` `1.9.4`, `@tailwindcss/vite` / `tailwindcss` `4.3.3`
- **Linting:** ESLint `10.9.0` (`@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)

---

## 3. Repository Structure

```text
Smart_Enterprise_Procurement_System-Main/
├── README.md
├── PROJECT_DOCUMENTATION.md          # This full technical & functional reference
├── EPS_Files/                        # Architecture diagrams, presentations, workflow PDFs
├── eps_backend/                      # Spring Boot 3.5.4 REST API & Flyway migrations
│   ├── pom.xml
│   ├── *.postman_collection.json     # Postman test collections & API guides (*.md)
│   └── src/main/
│       ├── java/com/eps/
│       │   ├── config/               # AsyncConfig, WebCorsConfig
│       │   ├── controller/           # REST controllers grouped by domain
│       │   ├── dto/                  # Request/Response DTOs
│       │   ├── entity/               # 29+ JPA entities mapped to PostgreSQL tables
│       │   ├── exception/            # GlobalExceptionHandler
│       │   ├── repository/           # Spring Data JPA repositories
│       │   └── service/              # Business logic & service implementations
│       └── resources/
│           ├── application.properties
│           └── db/migration/         # Flyway SQL migrations (V1 through V32)
└── eps_frontend/                     # React + Vite single-page web application
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── index.css                 # Unified stylesheet for the entire application
        ├── App.jsx                   # App shell, workspace navigation, Raise & Requests views
        ├── components/
        │   ├── common/EpsLogo.jsx    # Terracotta-on-peach SVG brand mark & wordmark
        │   └── procurement/          # RequestTable.jsx, StatusBadge.jsx
        ├── features/
        │   ├── auth/LoginPage.jsx
        │   ├── catalog/CatalogPage.jsx
        │   ├── dashboard/DashboardPage.jsx
        │   └── admin/                # Admin & Supplier portal feature pages
        └── services/authApi.js       # Axios API client + resilient offline/demo fallbacks
```

---

## 4. Database Configuration & Schema (`eps_db`)

### Connection & Hibernate Settings (`eps_backend/src/main/resources/application.properties`)
- **JDBC URL:** `jdbc:postgresql://localhost:5432/eps_db`
- **Credentials:** `postgres` / `postgres`
- **DDL Mode:** `spring.jpa.hibernate.ddl-auto=validate` (schema managed exclusively by Flyway)
- **Flyway:** Enabled (`classpath:db/migration`), `32` versioned SQL migrations (`V1` to `V32`)
- **Server Port:** `8080`
- **SMTP Mail:** Configured for `smtp.gmail.com:587` with STARTTLS

### JPA Entities & PostgreSQL Table Mapping
| Domain | Entity Class | PostgreSQL Table |
|---|---|---|
| **Organization** | `Organization` | `organization` |
| | `Department` | `department` |
| | `Role` | `role` |
| | `Permission` | `permission` |
| | `User` | `"user"` |
| **Catalog** | `Category` | `category` |
| | `Product` | `product` |
| | `ProductImage` | `product_image` |
| **Supplier** | `Supplier` | `supplier` |
| | `SupplierContact` | `supplier_contact` |
| **Procurement** | `Cart` | `cart` |
| | `CartItem` | `cart_item` |
| | `PurchaseRequisition` | `purchase_request` |
| | `PurchaseRequisitionItem` | `purchase_request_item` |
| | `ApprovalHierarchy` | `approval_hierarchy` |
| | `ApprovalHistory` | `approval_history` |
| | `ApprovalRule` | `approval_rule` |
| | `PurchaseOrder` | `purchase_order` |
| | `PurchaseOrderItem` | `purchase_order_item` |
| | `PackageTracking` | `package_tracking` |
| | `PurchaseOrderFeedback` | `purchase_order_feedback` |
| | `GoodsReceiptNote` | `goods_receipt` |
| | `GoodsReceiptItem` | `goods_receipt_item` |
| **Finance** | `Budget` | `budget` |
| | `Invoice` | `invoice` |
| | `InvoiceItem` | `invoice_item` |
| | `Payment` | `payment` |
| | `PaymentGatewayTransaction` | `payment_gateway_transaction` |
| **Inventory** | `Warehouse` | `warehouse` |
| | `Inventory` | `inventory` (`unique(warehouse_id, product_id)`) |
| | `StockMovement` | `stock_movement` |
| **Common** | `Attachment` | `attachment` |
| | `AuditLog` | `audit_log` |
| | `Notification` | `notification` |

### Key Flyway Migration Milestones (`V1`–`V32`)
- `V1`–`V8`: Core 29-table schema, approval hierarchy, attachments, audit log, budgets/notifications, initial seed data (`ABC001`), and cart tables.
- `V9`–`V14`: Payment gateway transactions, cart-to-PO linkage, product `verified` flag, optimistic locking `@Version` columns, and `approval_rule`.
- `V15`–`V18`: Default `EMPLOYEE` role, requested `ADMIN` account (`techcraftx09@gmail.com`), contract management cleanup.
- `V19`–`V24`: Package tracking, PO feedback, supplier authentication (`password` column and seeded supplier accounts).
- `V25`–`V31`: Full software/hardware/Lenovo/laptop catalogs, normalized `Laptops` category, and procurement departments.
- `V32__ensure_demo_employee_password.sql`: Sets `'password123'` (`ACTIVE`) for demo employee `rajesh.kumar@abctech.com` (replacing `$2a$10$placeholderhash` from `V7`) and ensures demo supplier accounts have `'supplier123'`.

---

## 5. Backend REST API Reference (`http://localhost:8080`)

### CORS & Exception Handling
- **CORS (`WebCorsConfig`):** Allows `/api/**` from `http://localhost:*` and `http://127.0.0.1:*` for `GET, POST, PUT, PATCH, DELETE, OPTIONS`.
- **Global Errors (`GlobalExceptionHandler`):** Returns structured JSON `{ timestamp, status, error, message }` for `EntityNotFoundException` (`404`), `DataIntegrityViolationException` (`409`), `MethodArgumentNotValidException` (`400`), and `RuntimeException` (`400`).

### Authentication
| Controller | Method & Path | Description |
|---|---|---|
| `AuthController` | `POST/GET /api/auth/register` | Register a new employee account (`fullName`, `email`, `password`) |
| `AuthController` | `POST/GET /api/auth/login` | Employee/user login (`email`, `password`) |
| `AuthController` | `POST /api/auth/supplier/login` | Supplier portal login (`@Valid LoginRequest`) |
| `AdminAuthController` | `POST/GET /api/admin/auth/login` | Administrator login (`ADMIN` role enforced) |

### Catalog & Verification
| Controller | Base Path | Key Endpoints |
|---|---|---|
| `CategoryController` | `/api/categories` | Standard CRUD (`GET`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}`) |
| `ProductController` | `/api/products` | Standard CRUD |
| `AdminProductController` | `/api/admin/products` | `PATCH /{id}/verify?verified=true\|false` |
| `ProductImageController` | `/api/product-images` | Standard CRUD |

### Procurement, Approvals, Cart & Fulfillment
| Controller | Base Path | Key Endpoints |
|---|---|---|
| `PurchaseRequisitionController` | `/api/purchase-requisitions` | CRUD + `GET ?requestedById=` + `PATCH /{id}/status` |
| `PurchaseRequisitionItemController` | `/api/purchase-requisition-items` | Standard CRUD |
| `CartController` | `/api/cart` | `GET /{userId}`, `POST /{userId}`, `POST/PUT/DELETE /{userId}/items/{productId}`, `DELETE /{userId}/clear`, `GET /{userId}/or-create` |
| `PurchaseOrderController` | `/api/purchase-orders` | CRUD + `PATCH/POST /{id}/status`, `GET /{id}/status`, `GET/POST /by-number/{poNumber}/status` |
| `PurchaseOrderItemController` | `/api/purchase-order-items` | Standard CRUD |
| `PackageTrackingController` | `/api/purchase-orders` | `GET /{purchaseOrderId}/tracking`, `PUT /{purchaseOrderId}/tracking`, `POST /{purchaseOrderId}/tracking/{userId}` |
| `PurchaseOrderFeedbackController` | `/api/purchase-orders` | `POST /{purchaseOrderId}/feedback/{reviewerUserId}` |
| `ApprovalHierarchyController` | `/api/approval-hierarchies` | Standard CRUD |
| `ApprovalHistoryController` | `/api/approval-histories` | Standard CRUD |
| `ApprovalRuleController` | `/api/approval-rules` | Standard CRUD |
| `GoodsReceiptNoteController` | `/api/goods-receipt-notes` | Standard CRUD |
| `GoodsReceiptItemController` | `/api/goods-receipt-items` | Standard CRUD |

### Finance, Invoices & Payment Gateway
| Controller | Base Path | Key Endpoints |
|---|---|---|
| `PaymentGatewayController` | `/api/payment-gateway` | `GET /methods`, `POST /payments`, `POST /payments/{transactionId}/confirm-otp` |
| `PaymentController` | `/api/payments` | Standard CRUD |
| `InvoiceController` | `/api/invoices` | CRUD + `GET /my?userId=`, `GET /{id}/download` (CSV) |
| `InvoiceItemController` | `/api/invoice-items` | Standard CRUD |
| `BudgetController` | `/api/budgets` | Standard CRUD |

### Organization, Suppliers, Inventory & CSV Exports
| Controller | Base Path | Key Endpoints |
|---|---|---|
| `OrganizationController` | `/api/organizations` | Standard CRUD |
| `DepartmentController` | `/api/departments` | Standard CRUD |
| `UserController` | `/api/users` | CRUD + `GET /{id}/status` |
| `RoleController` | `/api/roles` | Standard CRUD |
| `PermissionController` | `/api/permissions` | Standard CRUD |
| `SupplierController` | `/api/suppliers` | Standard CRUD |
| `SupplierContactController` | `/api/supplier-contacts` | Standard CRUD |
| `WarehouseController` | `/api/warehouses` | Standard CRUD |
| `InventoryController` | `/api/inventories` | Standard CRUD |
| `StockMovementController` | `/api/stock-movements` | Standard CRUD |
| `AttachmentController` | `/api/attachments` | Standard CRUD |
| `AuditLogController` | `/api/audit-logs` | Standard CRUD |
| `NotificationController` | `/api/notifications` | Standard CRUD |
| `CsvExportController` | `/api/exports`, `/api/csv`, `/api/admin/reports` | `GET /{dataset}/download` (`users`, `products`, `suppliers`, `organizations`, `carts`, `purchase-orders`, `invoices`, `payments`), `GET /download-csv` |

---

## 6. Frontend Architecture & UI Design System (`eps_frontend`)

### Unified Single-File CSS (`src/index.css`)
All styling across login, workspace layout, catalog, admin consoles, checkout, and supplier operations is consolidated into **`eps_frontend/src/index.css`** (imported once in `src/main.jsx`).

| Design Element | Value | Usage |
|---|---|---|
| **Signature peach** | `#FFE5B4` | Login backdrop gradient, selected sidebar nav item, active tabs/pills, highlights |
| **Primary buttons** | `#A63F1B` (`#FFFFFF` text) | Main CTAs (`Submit`, `Sign in`, `Approve`, `Disburse Payout`, `Add to cart`) |
| **Button hover** | `#873014` | Primary action hover states |
| **Sidebar** | `#27211F` | Dark navigation sidebar with `#FFE5B4` active item & `#29221E` dark text |
| **Page background** | `#FFF9F2` | Warm off-white workspace canvas |
| **Cards & tables** | `#FFFFFF` | Dashboard cards, forms, modals, and table surfaces (`12px` radius) |
| **Main text** | `#29221E` | Headings, table titles, KPI figures, body text |
| **Muted text** | `#71645C` | Captions, subtitles, timestamps, table headers |
| **Borders** | `#EADDD0` | Card outlines, dividers, inputs, table rows |
| **Logo (`EpsLogo.jsx`)** | `#A63F1B` on `#FFE5B4` | Terracotta hexagonal emblem on peach badge with `#29221E` (`#FFFFFF` on dark sidebar) **EPS** wordmark |
| **Typography** | `NB International Pro` (`Inter` fallback) | `500` Medium for headings, buttons, and navigation; `400` Regular for body text |

### Role-Based Views & Components
1. **Authentication (`src/features/auth/LoginPage.jsx`):**
   - Supports **Team member (`EMPLOYEE`)**, **Administrator (`ADMIN`)**, and **Supplier (`SUPPLIER`)** sign-in plus Employee self-registration.
   - Includes 1-click demo credential fillers (including 6 supplier profiles: Dell, Microsoft, Adobe, Atlassian, Zoho, Slack).
2. **Employee Workspace (`App.jsx`, `DashboardPage.jsx`, `CatalogPage.jsx`, `RequestTable.jsx`, `StatusBadge.jsx`):**
   - **`dashboard`:** KPI summary, pipeline signal banner, recent requisitions table, and 3-tier approval workflow visual.
   - **`requests`:** Searchable, status-filterable requisitions register with 1-click CSV export.
   - **`raise` (`RaiseRequestPage`):** Live catalog & department dropdowns, automatic fixed supplier & UPI VPA matching (`getSupplierByCategoryAndItem`), real-time INR total calculation, DB submission + confetti celebration modal.
   - **`catalog` (`CatalogPage`):** Searchable, category-filtered product showcase with cart counter.
3. **Administrator Workspace (`src/features/admin/`):**
   - **`admin-dashboard` (`AdminDashboardPage.jsx`):** Spend committed, pending verifications, requisitions in review, active POs, department spend bars, and top categories.
   - **`product-verification` (`ProductVerificationPage.jsx`):** Search/filter catalog SKUs, toggle verification status (`PATCH /api/admin/products/{id}/verify`), and add new products.
   - **`approvals` (`AdminApprovalsPage.jsx`):** Multi-tier approval hierarchy flow (`Manager` -> `Finance` -> `Procurement Head`), approve/reject actions (`PATCH /api/purchase-requisitions/{id}/status`), auto-generation of approved POs for checkout.
   - **`purchase-orders` (`AdminOrdersPage.jsx`):** Purchase orders table, supplier bank/UPI directory modal & cards, invoices CSV downloads, and interactive **Supplier Disbursement Gateway** modal (Credit/Debit Card, UPI, QR Code, NEFT/RTGS) with 4-digit Admin MPIN keypad and receipt voucher.
   - **`payment` (`SecureCheckoutPage.jsx`):** Dedicated secure checkout screen for approved POs with card/UPI/QR modes, 4-digit MPIN pad, confetti confirmation, and receipt voucher.
   - **`reports` (`AdminReportsPage.jsx`):** 8 CSV report cards with schema preview modal and 1-click download from `/api/admin/reports/{dataset}/download` (with schema-matched fallback CSV generation if offline).
4. **Supplier Workspace (`SupplierOperationsPage.jsx`):**
   - **`supplier-operations`:** Vendor profile switcher, bank/UPI summary, allocated PO feed, interactive **Update Dispatch Status** modal (`ACCEPTED`, `IN_PRODUCTION`, `PACKED`, `DISPATCHED`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`), settlement ledger, and vendor catalog product creation.

---

## 7. Demo Credentials & Sandbox Codes

- **Administrator:** `techcraftx09@gmail.com` / `password`
- **Employee:** `rajesh.kumar@abctech.com` / `password123`
- **Suppliers:** `sales@dell.co.in` (and `sales@microsoft.eps`, `sales@adobe.eps`, `sales@atlassian.eps`, `sales@zoho.eps`, `sales@slack.eps`) / `supplier123`
- **Admin Checkout / Payout Authorization:** Demo MPIN `1234` (or sandbox OTP `123456`)

---

## 8. Setup, Build & Run Commands (Windows `cmd.exe`)

### Prerequisites
- PostgreSQL running on `localhost:5432` with database `eps_db`
- Java `21` and Node.js `v24+`

### 1. Run Backend (`eps_backend`)
```bat
cd eps_backend
"C:\Users\rajes\.m2\wrapper\dists\apache-maven-3.9.16-bin\5grr65jo27hi51sujmtcldfovl\apache-maven-3.9.16\bin\mvn.cmd" -o spring-boot:run
```
- **Compile only:**
  ```bat
  "C:\Users\rajes\.m2\wrapper\dists\apache-maven-3.9.16-bin\5grr65jo27hi51sujmtcldfovl\apache-maven-3.9.16\bin\mvn.cmd" -o compile
  ```

### 2. Run Frontend (`eps_frontend`)
```bat
cd eps_frontend
npm run dev
```
- **Production build:**
  ```bat
  npm run build
  ```
- **Note for PowerShell users:** Use `npm.cmd` instead of `npm` if `npm.ps1` is blocked by execution policy.
