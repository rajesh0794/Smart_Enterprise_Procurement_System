# Smart Enterprise Procurement System (EPS) — Architecture & Flows

## 1. High-Level System Architecture

```mermaid
flowchart TB
    UI["React 19 + Vite (Vercel / localhost:5173)\nSplit-Screen Auth · 8 Role Portals · Unified index.css"]
    API["Spring Boot 3.5.4 REST API (Java 21)\nSpring Security + JWTFilter + @PreAuthorize"]
    AUTH["Auth & RBAC\nJwtService · AuthServiceImpl · AdminAuthController"]
    PROC["Procurement & SoD\nPurchaseRequisitionServiceImpl · Catalog · Cart"]
    FIN["Finance & 3-Way Match\nFinanceEnhancementController (±2% Tolerance)"]
    OUTBOX["Outbox Relay & SSE\nOutboxRelayService · SseNotificationHub · Gmail SMTP"]
    S3["S3-Compatible Storage\nJava 21 AWS SigV4 · StorageController"]
    DB[("PostgreSQL (Smart_Eps)\nFlyway V1–V41 · outbox_event · processed_event")]

    UI -->|"JWT Bearer + HttpOnly Cookie + SSE"| API
    API --> AUTH
    API --> PROC
    API --> FIN
    API --> OUTBOX
    API --> S3
    AUTH --> DB
    PROC --> DB
    FIN --> DB
    OUTBOX --> DB
```

---

## 2. Authentication & Portal Routing Flow

1. **Role Selection (`LoginPage.jsx`)**:
   - **Workspace (6 roles)**: `EMPLOYEE`, `MANAGER`, `FINANCE`, `PROCUREMENT_HEAD`, `WAREHOUSE`, `AUDITOR` → `POST /api/auth/login`
   - **Admin**: `ADMIN` → `POST /api/admin/auth/login`
   - **Supplier**: `SUPPLIER` → `POST /api/auth/supplier/login`
2. **Token Issuance**:
   - Backend validates BCrypt password (with 5-attempt lockout) and issues a short-lived **JWT Access Token** + **`httpOnly` `eps_refresh_token` cookie**.
3. **Demo Mode**:
   - `src/config/demoAccounts.js` is dynamically imported **only** when `import.meta.env.VITE_DEMO_MODE === 'true'`, keeping demo credentials out of production builds.

---

## 3. End-to-End 6-Stage Procurement & Separation of Duties Flow

```mermaid
sequenceDiagram
    participant E as Employee
    participant M as Manager (L1)
    participant F as Finance (L2)
    participant H as Proc Head (L3)
    participant S as Supplier
    participant W as Warehouse

    E->>E: Browse image-free catalog & submit Requisition
    E->>M: Stage 1 (SoD: requester cannot self-approve)
    M->>F: L1 Approved -> Stage 2 Budget & ±2% 3-Way Match
    F->>H: L2 Approved -> Stage 3 Exclusive Final Sign-Off
    H->>S: L3 Approved -> Purchase Order (PO) Issued
    S->>W: Dispatch updated -> Goods Receipt (GRN) confirmed
    F->>S: Payout disbursed (SoD: requester blocked from payout)
```

---

## 4. Transactional Outbox & Real-Time Notification Flow

1. Business state changes (requisition submitted/approved/rejected, PO issued, GRN confirmed, payout completed) write an `outbox_event` row in the **same PostgreSQL transaction**.
2. `OutboxRelayService` (`@Scheduled`) polls unsent rows using `SELECT ... FOR UPDATE SKIP LOCKED`.
3. Events are deduplicated via `processed_event`, persisted to `notification`, pushed live to connected clients over **Server-Sent Events (`GET /api/notifications/stream`)**, and emailed via **Gmail / Mailhog SMTP**.
