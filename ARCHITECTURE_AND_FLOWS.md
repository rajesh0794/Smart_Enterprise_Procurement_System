# Smart Enterprise Procurement System (EPS) — Architecture & End-to-End Flows

This document explains how **Login & Role Routing**, **Multi-Tier Procurement & Three-Way Matching**, and the **Unified Design Token System** fit together across `eps_frontend` and `eps_backend`.

---

## 1. Login Switch, Demo Presets & Enterprise Role Flow

On `eps_frontend/src/features/auth/LoginPage.jsx`, the login controls work in **two layers**:

1. **Account Portal Switch (`Employee` | `Admin` | `Supplier`)** — selects which backend authentication endpoint receives the login request:
   - **Employee** (also covers `MANAGER`, `FINANCE`, `PROCUREMENT_HEAD`, `WAREHOUSE`, `AUDITOR`) -> `POST /api/auth/login`
   - **Admin** (`ADMIN`, `SUPER_ADMIN`) -> `POST /api/admin/auth/login`
   - **Supplier** (`SUPPLIER`) -> `POST /api/auth/supplier/login`
2. **1-Click Demo & Enterprise Role Presets**:
   - `Demo Employee` -> fills `rajesh.kumar@abctech.com` / `password123` (`EMPLOYEE`)
   - `Demo Admin` -> fills `techcraftx09@gmail.com` / `password` (`ADMIN`)
   - `Demo Supplier` -> switches portal to Supplier and shows vendor pills (`sales@dell.co.in` .. `sales@slack.eps` / `supplier123`)
   - `Enterprise Roles: Manager | Finance | Proc Head | Warehouse | Auditor` -> appears when the **Employee** portal tab is active and fills the corresponding Flyway-seeded enterprise account (`anitha.reddy@abctech.com`, `rahul.verma@abctech.com`, `head@abctech.com`, `warehouse@abctech.com`, `auditor@abctech.com`, password `password123`). All of these authenticate through `POST /api/auth/login` and receive their true database role in the JWT!

```mermaid
flowchart TD
    A["LoginPage.jsx"] --> B{"Portal Tab Selected?"}
    B -->|"Employee Tab"| C["Optional Preset: Demo Employee OR Enterprise Roles (Manager, Finance, Proc Head, Warehouse, Auditor)"]
    B -->|"Admin Tab"| D["Optional Preset: Demo Admin (techcraftx09@gmail.com)"]
    B -->|"Supplier Tab"| E["Optional Preset: Demo Supplier (Dell, Microsoft, Adobe, Atlassian, Zoho, Slack)"]

    C -->|"POST /api/auth/login"| F["AuthServiceImpl + BCrypt + 5-Fail Lockout + JwtService"]
    D -->|"POST /api/admin/auth/login"| F
    E -->|"POST /api/auth/supplier/login"| F

    F -->|"Returns { accessToken, refreshToken, role, userId, departmentId }"| G["App.jsx: handleLogin()"]
    G --> H["normalizeRole(user.role) + getRoleMeta(role)"]
    H --> I["getMenuForRole(role) builds Grouped Sidebar"]
    H --> J["Route to Default Role View"]

    J -->|"EMPLOYEE"| K1["Employee Dashboard v2 (dashboard)"]
    J -->|"MANAGER"| K2["ManagerDashboardPage (manager-dashboard)"]
    J -->|"FINANCE"| K3["FinanceDashboardPage (finance-dashboard)"]
    J -->|"PROCUREMENT_HEAD"| K4["ProcurementHeadDashboardPage (head-dashboard)"]
    J -->|"ADMIN / SUPER_ADMIN"| K5["Admin Dashboard v2 (admin-dashboard)"]
    J -->|"SUPPLIER"| K6["SupplierOperationsPage (supplier-operations)"]
    J -->|"WAREHOUSE"| K7["WarehouseDashboardPage (warehouse-dashboard)"]
    J -->|"AUDITOR"| K8["AuditorDashboardPage (auditor-dashboard)"]
```

### Seeded Accounts Reference (`V37` + `PasswordMigrationRunner`)

| Button / Role | Email | Password | Resolved Role | Landing View |
|---|---|---|---|---|
| **Demo Employee** | `rajesh.kumar@abctech.com` | `password123` | `EMPLOYEE` | `dashboard` |
| **Enterprise -> Manager** | `anitha.reddy@abctech.com` | `password123` | `MANAGER` | `manager-dashboard` |
| **Enterprise -> Finance** | `rahul.verma@abctech.com` | `password123` | `FINANCE` | `finance-dashboard` |
| **Enterprise -> Proc Head** | `head@abctech.com` | `password123` | `PROCUREMENT_HEAD` | `head-dashboard` |
| **Enterprise -> Warehouse** | `warehouse@abctech.com` | `password123` | `WAREHOUSE` | `warehouse-dashboard` |
| **Enterprise -> Auditor** | `auditor@abctech.com` | `password123` | `AUDITOR` | `auditor-dashboard` |
| **Demo Admin** | `techcraftx09@gmail.com` | `password` | `ADMIN` | `admin-dashboard` |
| **Demo Supplier** | `sales@dell.co.in` | `supplier123` | `SUPPLIER` | `supplier-operations` |

---

## 2. End-to-End Procurement, Approval & Outbox Flow

```mermaid
sequenceDiagram
    actor Emp as Employee
    actor Mgr as Manager (L1)
    actor Fin as Finance (L2)
    actor Head as Procurement Head (L3)
    actor Sup as Supplier
    actor Wh as Warehouse
    participant API as Spring Boot API
    participant DB as PostgreSQL + Outbox (V38)

    Emp->>API: POST /api/purchase-requisitions (Raise Request)
    API->>DB: Save PurchaseRequisition + outbox_event(requisition.submitted)
    Mgr->>API: PATCH /api/purchase-requisitions/{id}/status (APPROVED / comments)
    API->>DB: Log ApprovalHistory + outbox_event(requisition.approved)
    Fin->>API: GET /api/budgets/department/{id}/utilization
    Head->>API: Convert Requisition -> PurchaseOrder
    Sup->>API: Accept PO & Update Dispatch Tracking
    Wh->>API: Log Goods Receipt Note (GRN)
    Fin->>API: GET /api/invoices/{id}/match (PO vs GRN vs Invoice)
    API-->>Fin: MATCHED / PO_MATCHED_PENDING_GRN / VARIANCE
    Head->>API: Execute Payment Disbursement (UPI / Gateway)
```

---

## 3. Full System Architecture Diagram

```mermaid
flowchart LR
    subgraph FE["Frontend — eps_frontend (React 19 + Vite)"]
        CSS["Single Unified Stylesheet<br/>src/index.css<br/>(Tokens + Dark Theme + Components)"]
        Cfg["Role Config<br/>roles.js + menuConfig.js"]
        Shell["App.jsx Workspace Shell<br/>Grouped Sidebar · Ctrl+K Search · Bell · Theme"]
        Views["Role Workspaces<br/>Dashboard v2 · Admin v2 · RoleDashboards.jsx"]
        Api["services/authApi.js<br/>Axios Bearer + 401 Refresh Interceptor"]
    end

    subgraph SEC["Backend Security — eps_backend (Spring Boot 3.5.4 / Java 21)"]
        JwtF["JwtAuthenticationFilter + SecurityConfig"]
        Ctrls["Controllers<br/>Auth · Dashboard · FinanceEnhancement<br/>RequisitionEnhancement · GlobalSearch"]
        Svcs["Services + OutboxService<br/>GlobalExceptionHandler (EpsApiException)"]
    end

    subgraph DATA["Data & Infra — docker-compose.yml"]
        PG["PostgreSQL 16 (eps_db)<br/>Flyway V1..V38 + outbox_event"]
        RD["Redis 7"]
        KF["Apache Kafka 3.8 (KRaft)"]
        MH["Mailhog SMTP"]
    end

    CSS --> Views
    Cfg --> Shell --> Views --> Api
    Api -->|"HTTPS/HTTP + Bearer JWT"| JwtF --> Ctrls --> Svcs --> PG
    Svcs -.->|"Outbox Relay Target"| KF
    Svcs -.->|"Cache Target"| RD
    Svcs -.->|"Email Target"| MH
```

---

## 4. Design Token & Component Architecture (`eps_frontend/src/index.css`)

All styling lives in a **single file** (`eps_frontend/src/index.css`) and is driven by CSS custom properties:

- **Brand & Surface Tokens:** `--peach: #FFE5B4`, `--terracotta: #A63F1B`, `--terracotta-hover: #873014`, `--sidebar-bg: #27211F`, `--page-bg: #FFF9F2`, `--surface: #FFFFFF`, `--ink: #29221E`.
- **Dark Mode (`:root[data-theme='dark']`):** Controlled from the sidebar toggle in `App.jsx` via `document.documentElement.dataset.theme = darkMode ? 'dark' : 'light'`.
- **Status Badges (`StatusBadge.jsx`):** Combines `.badge` + semantic `.st-*` classes (`st-draft`, `st-pending`, `st-in-review`, `st-approved`, `st-rejected`, `st-ordered`, `st-shipped`, `st-delivered`, `st-paid`) with backward-compatible `.status-badge` rules.
- **Role Indicators (`.role-chip[data-role='...']`):** Topbar pill reads `[data-role={role}]` (`EMPLOYEE`, `MANAGER`, `FINANCE`, `PROCUREMENT_HEAD`, `ADMIN`, `SUPPLIER`, `WAREHOUSE`, `AUDITOR`) and paints its status indicator from `--role-*` tokens.
- **Numeric Tabular Alignment:** `.num`, `table td.num`, `.kpi-value`, `.kpi-grid strong`, and `.match-metrics strong` enforce `font-variant-numeric: tabular-nums` so currency columns align cleanly.
- **Optional Bundled Fonts:** `--eps-font` uses `'NB International Pro', 'Inter Variable', 'Inter'` and `--eps-font-mono` uses `'JetBrains Mono Variable', 'JetBrains Mono'`. If you later install `@fontsource-variable/inter` and `@fontsource-variable/jetbrains-mono` online, import them in `src/main.jsx`.
- **Bootstrap-Style Primitives:** `.container-fluid`, `.row`, `.col-*`, `.form-control`, `.form-select`, `.btn-outline-secondary`, `.alert-*`, `.table-responsive`, `.table-hover`, `.nav-pills`, `.breadcrumb` are all defined inside `src/index.css` on top of the brand palette tokens.

---

## 5. Server Security, Separation of Duties, ±2% Match & Outbox/Gmail Relay

- **JWT & `@PreAuthorize`:** `SecurityConfig` and `@EnableMethodSecurity` authorize endpoints strictly from the JWT `role` claim (`EpsPrincipal(userId, email, role)`). `/api/admin/auth/login` rejects non-admin accounts on the server, and `AuthController` issues `httpOnly` `eps_refresh_token` cookies while Axios serializes parallel `401` refreshes into a single `/api/auth/refresh` request.
- **Separation of Duties (`PurchaseRequisitionServiceImpl` & `PaymentGatewayServiceImpl`):**
  1. Requesters cannot approve or reject their own requisitions.
  2. Approvals enforce strict single-role stage ownership (`Stage 1 -> MANAGER`, `Stage 2 -> FINANCE` with `BudgetReservation`, `Stage 3 -> PROCUREMENT_HEAD` only).
  3. Requesters cannot initiate or confirm payouts (`PaymentGatewayServiceImpl`) for their own requests/POs.
- **Demo Gating:** Frontend preset buttons require `VITE_DEMO_MODE=true` (enabled in `.env.development`, disabled in `.env.example`), and `PasswordMigrationRunner` runs only under `@Profile({"demo", "dev"})`.
- **Three-Way Match Tolerance:** `/api/invoices/{id}/match?tolerancePercent=2.0` verifies `variancePct <= tolerancePercent` (default `±2.0%`) and persists `matchStatus`, `varianceAmount`, `tolerancePct`, and `matchNotes` onto `invoice`.
- **Outbox Relay, Gmail SMTP & Live SSE:** `OutboxRelayService` (`@Scheduled`) locks `PENDING` rows via `SELECT ... FOR UPDATE SKIP LOCKED`, checks `processed_event` for idempotency, creates DB `Notification` rows, calls `NotificationService` (`JavaMailSender` via Gmail SMTP port `587` or local Mailhog port `1025`), marks `SENT` (or `DEAD_LETTER` after 3 retries), and pushes live events over `GET /api/notifications/stream` (`SseEmitter`).
