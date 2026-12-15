# EPS Demo Logins & Troubleshooting Reference

All seeded user accounts, passwords, backend auth endpoints, and landing dashboards for **Smart Enterprise Procurement System (EPS)**.

> **Demo Flags:**
> - **Frontend presets:** Shown when `VITE_DEMO_MODE=true` (configured in `eps_frontend/.env.development` for `npm run dev`; keep `false` in production builds).
> - **Backend BCrypt seeding & Flyway auto-repair:** Runs only under `@Profile({"demo", "dev"})` (`spring.profiles.active=demo` default in `application.properties`; switch to `SPRING_PROFILES_ACTIVE=prod` in production).

---

## 1. All Working Accounts & Credentials

### Employee Portal (`POST /api/auth/login`)
Select the **Employee** portal switch at the top of the login card (or click the corresponding preset button when `VITE_DEMO_MODE=true`).

| Role | Display Name | Email | Password | Landing View |
|---|---|---|---|---|
| **EMPLOYEE** | Rajesh Kumar | `rajesh.kumar@abctech.com` | `password123` | `dashboard` |
| **MANAGER** | Anitha Reddy | `anitha.reddy@abctech.com` | `password123` | `manager-dashboard` |
| **FINANCE** | Rahul Verma | `rahul.verma@abctech.com` | `password123` | `finance-dashboard` |
| **PROCUREMENT_HEAD** | Meera Iyer | `head@abctech.com` | `password123` | `head-dashboard` |
| **WAREHOUSE** | Vikram Rao | `warehouse@abctech.com` | `password123` | `warehouse-dashboard` |
| **AUDITOR** | Arjun Menon | `auditor@abctech.com` | `password123` | `auditor-dashboard` |

### Admin Portal (`POST /api/admin/auth/login`)
Only `ADMIN` / `SUPER_ADMIN` accounts are permitted on this endpoint; non-admins are rejected with `401 Unauthorized`.

| Role | Display Name | Email | Password | Landing View |
|---|---|---|---|---|
| **ADMIN** | Techcraft Admin | `techcraftx09@gmail.com` | `password` | `admin-dashboard` |

### Supplier Portal (`POST /api/auth/supplier/login`)

| Role | Supplier Name | Email | Password | Landing View |
|---|---|---|---|---|
| **SUPPLIER** | Dell India Pvt Ltd | `sales@dell.co.in` | `supplier123` | `supplier-operations` |
| **SUPPLIER** | Adobe India | `sales@adobe.eps` | `supplier123` | `supplier-operations` |
| **SUPPLIER** | Microsoft India | `sales@microsoft.eps` | `supplier123` | `supplier-operations` |
| **SUPPLIER** | Atlassian India | `sales@atlassian.eps` | `supplier123` | `supplier-operations` |
| **SUPPLIER** | Slack Technologies | `sales@slack.eps` | `supplier123` | `supplier-operations` |
| **SUPPLIER** | Zoho Corporation | `sales@zoho.eps` | `supplier123` | `supplier-operations` |

---

## 2. How Separation of Duties Works Across These Logins

1. **Raise Request** -> Sign in as **Employee** (`rajesh.kumar@abctech.com`) -> submit a purchase requisition.
2. **Level 1 Approval** -> Sign in as **Manager** (`anitha.reddy@abctech.com`) -> approves Stage 1 (`IN_REVIEW`, Stage 2).
3. **Level 2 Approval & Budget Reserve** -> Sign in as **Finance** (`rahul.verma@abctech.com`) -> approves Stage 2 (`IN_REVIEW`, Stage 3, creates `budget_reservation`).
4. **Level 3 Final Approval** -> Sign in as **Procurement Head** (`head@abctech.com`) only -> marks `APPROVED`.
5. **Dispatch & Goods Receipt** -> Sign in as **Supplier** (`sales@dell.co.in`) to update shipping, then **Warehouse** (`warehouse@abctech.com`) to confirm GRN.
6. **Three-Way Match & Payout** -> **Finance** checks `±2%` match on invoice (`GET /api/invoices/{id}/match`), then **Finance / Admin** executes payout (blocked if acting user is the requester).

---

## 3. Why `Manager` & `Finance` Failed Previously (Fixed in `V41`)

- Migrations `V37` and `V40` only ran `UPDATE "user" ...` for `anitha.reddy@abctech.com` and `rahul.verma@abctech.com`. Because those two rows were missing in the local database, `UPDATE` modified `0` rows and logins returned `401 Unauthorized`.
- `V41__ensure_all_role_demo_accounts.sql` performs an `INSERT ... ON CONFLICT (email) DO UPDATE` upsert for all 7 internal role users, resetting `failed_attempts = 0` and `locked_until = NULL`, and `PasswordMigrationRunner` hashes the passwords with BCrypt on startup.

