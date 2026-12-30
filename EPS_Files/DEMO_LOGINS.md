# EPS Demo Logins & Role-by-Role Reference

All seeded primary `@company.com` accounts, passwords, backend auth endpoints, and landing dashboards for **Smart Enterprise Procurement System (EPS)** (`V47` seed).

> **Demo Flags:**
> - **Frontend presets:** Shown when `VITE_DEMO_MODE=true` (configured in `eps_frontend/.env.development`).
> - **Backend BCrypt seeding & Flyway auto-repair:** Runs under `@Profile({"demo", "dev"})` (`spring.profiles.active=demo` default in `application.properties`).

---

## 1. Primary Enterprise Accounts (`@company.com`)

### Employee Portal (`POST /api/auth/login`)

| Role | Display Name | Email | Password | Landing View |
|---|---|---|---|---|
| **EMPLOYEE** | Ravi Kumar | `ravi.k@company.com` | `password123` | `dashboard` |
| **MANAGER** | Anita Rao | `anita.r@company.com` | `password123` | `manager-dashboard` |
| **FINANCE (L2 & Initiator)** | Meera Nair | `meera.f@company.com` | `password123` | `finance-dashboard` |
| **FINANCE (2nd Confirmer)** | Kiran Deshmukh | `kiran.f@company.com` | `password123` | `finance-dashboard` |
| **FINANCE (Locked Demo)** | Suresh Menon | `suresh.m@company.com` | `password123` | 🔒 Locked (5 failed attempts — unlock via Admin) |
| **PROCUREMENT_HEAD** | Vikram Iyer | `head@company.com` | `password123` | `head-dashboard` |
| **WAREHOUSE** | Arjun Patil | `warehouse@company.com` | `password123` | `warehouse-dashboard` |
| **AUDITOR** | Priya Menon | `auditor@company.com` | `password123` | `auditor-dashboard` |

### Admin Portal (`POST /api/admin/auth/login`)

| Role | Display Name | Email | Password | Landing View |
|---|---|---|---|---|
| **ADMIN** | Siddharth Sharma | `admin@company.com` | `password123` | `admin-dashboard` |

### Supplier Portal (`POST /api/auth/supplier/login`)

| Role | Supplier Name | Email | Password | Landing View |
|---|---|---|---|---|
| **SUPPLIER** | Dell India Pvt Ltd (Partner A) | `sales@dell.co.in` | `supplier123` | `supplier-operations` |
| **SUPPLIER** | Ingram Micro India (Vendor B) | `sales@ingram.eps` | `supplier123` | `supplier-operations` |
| **SUPPLIER** | Microsoft India | `sales@microsoft.eps` | `supplier123` | `supplier-operations` |
| **SUPPLIER** | Adobe India | `sales@adobe.eps` | `supplier123` | `supplier-operations` |
| **SUPPLIER** | Atlassian India | `sales@atlassian.eps` | `supplier123` | `supplier-operations` |
| **SUPPLIER** | Zoho Corporation | `sales@zoho.eps` | `supplier123` | `supplier-operations` |

---

## 2. Seeded End-to-End Scenario (`V47`)

- **Engineering Q3 Budget:** Allocated `₹30,00,000`, Spent `₹14,20,000`, Reserved `₹3,10,000` (`PR-2026-0139`) -> Available **`₹12,70,000`**.
- **Manager L1 Queue:** `PR-2026-0142` (`10 × Dell Latitude 5440 @ ₹78,000 + 18% GST = ₹9,20,400`, Ravi Kumar).
- **Finance L2 Queue:** `PR-2026-0141` (`₹2,83,200`) ready to Reserve Funds & Approve.
- **Finance 3-Way Match:**
  - `INV-DL-5531` (`PO-2026-0087` / `GRN-2026-0061` Qty 10): `₹9,25,000` (0.50% variance -> **Auto-Matched**; dual-control transaction `PG-2026-DUAL-0087` initiated by Kiran awaits confirmation by Meera).
  - `INV-DL-5538` (`PO-2026-0088` / `GRN-2026-0062`): `₹9,50,000` (3.22% variance -> **Flagged: Mismatch**).
  - `INV-DL-5540` (`PO-2026-0089` / `GRN-2026-0063` partial 8/10): **Quantity Mismatch (Blocked)**.
- **Procurement Head L3 Queue:** `PR-2026-0139` (`₹3,10,000`) & `PR-2026-0140` (`₹9,20,400`, dual quotation verified) ready for Vendor Comparison (`Dell ₹78,000 vs Ingram ₹81,500`) & Convert to PO.
- **Supplier (`sales@dell.co.in`):** `PO-2026-0090` awaiting Accept / Reject / Propose Date; `PO-2026-0087` with `BD-77821`.
- **Admin (`admin@company.com`):** `suresh.m@company.com` locked after 5 failed attempts in `login_attempt_log` ready to unlock with reason.
