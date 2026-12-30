# Smart Enterprise Procurement System (EPS / Procure Flow) — Complete Project Documentation

## 1. Executive Summary
**Smart Enterprise Procurement System (EPS / Procure Flow)** is an enterprise-grade, role-isolated procurement platform built with **Spring Boot 3.5.4 (Java 21)**, **React 19 + Vite**, **Neon PostgreSQL (Flyway V1–V47)**, and **Neon S3-Compatible Object Storage**. It replaces ad-hoc email/spreadsheet purchasing with a governed, auditable pipeline featuring **JWT + HttpOnly Refresh Token authentication**, **Separation of Duties**, **±2% Three-Way Invoice Matching**, **Dual-Control Finance Payouts**, **Transactional Outbox + SSE/Gmail Notifications**, and **8 specialized Enterprise Role Portals**.

---

## 2. Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite, Lucide React icons, single unified `src/index.css` design system |
| **Backend** | Java 21, Spring Boot 3.5.4, Spring Security, Spring Data JPA, Spring Mail |
| **Database** | Neon PostgreSQL (`Smart_Eps`), Flyway migrations (`V1`–`V47`) |
| **Object Storage** | Neon S3-compatible Storage (`NeonS3StorageService` with Java 21 AWS SigV4) |
| **Security** | Stateless JWT access tokens, `httpOnly` `eps_refresh_token` cookies, BCrypt, 5-attempt account lockout |
| **Messaging & Real-Time** | Transactional Outbox (`FOR UPDATE SKIP LOCKED`), `processed_event` idempotency, Server-Sent Events (`/api/notifications/stream`), Gmail/Mailhog SMTP |
| **Deployment** | Vercel (`eps_frontend/vercel.json` SPA rewrites), `.env` / environment-based secrets |

---

## 3. System Architecture & Procurement Flow

```text
React 19 + Vite (Vercel / localhost:5173)
        │  JWT Bearer + HttpOnly Refresh Cookie + SSE
        ▼
Spring Boot 3.5.4 REST API (SecurityConfig + @PreAuthorize)
        ├── Auth & RBAC (JwtService, AuthServiceImpl, 8 Enterprise Roles)
        ├── Procurement & Separation of Duties (PurchaseRequisitionServiceImpl)
        ├── Finance & ±2% 3-Way Match (FinanceEnhancementController)
        ├── Outbox Relay & SSE/Gmail (OutboxRelayService, SseNotificationHub)
        └── S3 Storage (NeonS3StorageService -> Neon S3 Bucket)
        │
        ▼
Neon PostgreSQL (Smart_Eps, Flyway V1–V41)
```

### End-to-End 6-Stage Procurement Pipeline
1. **Employee** — Browses the image-free Catalog, adds items to Cart, and submits a Purchase Requisition.
2. **Manager (Level 1)** — Reviews and approves/rejects department requests (cannot approve own request).
3. **Finance (Level 2)** — Verifies budget availability, reserves funds, performs **±2% Three-Way Matching** (PO vs. GRN vs. Invoice), and enforces dual-control payouts (two distinct Finance users).
4. **Procurement Head (Level 3)** — Reviews high-value requisitions (with mandatory second quotation over ₹5,00,000), compares vendor quotes, and converts to Purchase Order (PO).
5. **Supplier** — Accepts/rejects/proposes dates on POs, updates dispatch/shipment milestones, and uploads PDF invoices.
6. **Warehouse & Auditor** — Warehouse confirms Goods Receipt (GRN); Auditor reviews compliance metrics and approval trails.

---

## 4. Security & Governance
- **Authentication:** `POST /api/auth/login` and `POST /api/admin/auth/login` issue a short-lived JWT access token and set an `httpOnly` `eps_refresh_token` cookie.
- **Role-Based Access Control (RBAC):** Enforced server-side via `@PreAuthorize` on controllers, never by UI tabs alone.
- **Separation of Duties:**
  - Requesters cannot approve their own requisitions.
  - Stage 1 is restricted to `MANAGER`, Stage 2 to `FINANCE`, and Stage 3 to `PROCUREMENT_HEAD` only.
  - Payout initiation/confirmation (`PaymentGatewayServiceImpl`) blocks the original requester.
- **Account Protection:** BCrypt password hashing and automatic lockout after 5 failed login attempts.

---

## 5. Database & Storage
- **Neon PostgreSQL (`Smart_Eps`):** Managed via Flyway `V1` through `V41`, including `outbox_event`, `processed_event`, `refresh_token`, `invoice` match tolerance fields, and all 8 enterprise roles (`EMPLOYEE`, `MANAGER`, `FINANCE`, `PROCUREMENT_HEAD`, `WAREHOUSE`, `AUDITOR`, `ADMIN`, `SUPPLIER`).
- **Neon S3-Compatible Storage:** `NeonS3StorageService` and `StorageController` provide zero-dependency AWS SigV4 signed `PUT`/`GET` operations for attachments, invoices, and receipts.
- **Environment Configuration:** All database credentials, JWT secrets, SMTP/Gmail credentials, and S3 keys are injected via environment variables (`.env` excluded by `.gitignore`).

---

## 6. Frontend Design & Deployment
- **Unified Styling:** All styles live in `eps_frontend/src/index.css` using CSS custom properties (`#FFE5B4` signature peach, `#A63F1B` terracotta primary actions, `#27211F` dark sidebar, `#FFF9F2` warm page background, and `data-theme="dark"` support).
- **Login UI:** Clean centered white card on a light dotted canvas with an Enterprise Role `<select>` dropdown, optional `VITE_DEMO_MODE=true` demo fill, Email/Password fields, and account registration toggle.
- **Branding & Favicon:** Uses `src/assets/logo.svg` in the sidebar and `public/favicon.svg` (copied from `src/assets/favicon.svg`) in `index.html`.
- **Vercel Deployment:** Configured with `eps_frontend/vercel.json` for SPA routing and `https://*.vercel.app` CORS support on the backend.
