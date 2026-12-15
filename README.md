<div align="center">

# Smart Enterprise Procurement System (EPS · Procure Flow)

**Procure smarter. Approve faster.**

An enterprise-grade, role-isolated procurement platform built with **Spring Boot 3.5.4 (Java 21)**, **React 19 + Vite**, **PostgreSQL (Flyway V1–V41)**, and **S3-Compatible Object Storage**.

[![Java](https://img.shields.io/badge/Java-21-A63F1B?style=flat-square)](https://openjdk.org/projects/jdk/21/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5.4-2F7D4F?style=flat-square)](https://spring.io/projects/spring-boot)
[![React](https://img.shields.io/badge/React-19-2B6CB0?style=flat-square)](https://react.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Flyway%20V1--V41-3F7D6B?style=flat-square)](https://www.postgresql.org/)
[![Vercel](https://img.shields.io/badge/Frontend-Vercel%20Ready-27211F?style=flat-square)](https://vercel.com/)

</div>

---

##  Key Highlights

- **8 Enterprise Role Portals**: `EMPLOYEE`, `MANAGER`, `FINANCE`, `PROCUREMENT_HEAD`, `WAREHOUSE`, `AUDITOR`, `ADMIN`, and `SUPPLIER`
- **Strict Separation of Duties**:
  - Requesters cannot approve their own requisitions
  - Stage 1 (`MANAGER`) → Stage 2 (`FINANCE`) → Stage 3 (`PROCUREMENT_HEAD` exclusive final sign-off)
  - Payout initiation/confirmation blocks the original requester
- **±2% Three-Way Invoice Matching**: Automated PO vs. GRN vs. Invoice variance detection persisted on `Invoice`
- **JWT + HttpOnly Refresh Cookies**: Stateless access tokens, `httpOnly` `eps_refresh_token` cookies, BCrypt hashing, and 5-attempt lockout
- **Transactional Outbox & Real-Time Alerts**: `FOR UPDATE SKIP LOCKED` outbox relay, `processed_event` idempotency, Server-Sent Events (`/api/notifications/stream`), and Gmail/Mailhog SMTP
- **S3-Compatible Object Storage**: Zero-dependency Java 21 AWS SigV4 client for attachments, invoices, and receipts
- **Warm Peach & Terracotta UI**: Single unified `src/index.css` design system (`#FFE5B4` peach, `#A63F1B` terracotta, `#27211F` sidebar, light & dark themes)

---

## 6-Stage Procurement Pipeline

```text
01. Employee         ──▶ Raises requisition from image-free catalog
02. Manager (L1)     ──▶ Validates department necessity (SoD locked)
03. Finance (L2)     ──▶ Reserves budget & verifies ±2% 3-way match
04. Proc Head (L3)   ──▶ Exclusive final sign-off & Purchase Order (PO)
05. Supplier & GRN   ──▶ Dispatch updates ──▶ Warehouse QR Goods Receipt
06. Payout & Outbox  ──▶ Settlement disbursed + SSE & email notifications
```

---

##  Architecture

```text
React 19 + Vite (Vercel / localhost:5173)
        │  JWT Bearer + HttpOnly Refresh Cookie + SSE
        ▼
Spring Boot 3.5.4 REST API (SecurityConfig + @PreAuthorize)
        ├── Auth & RBAC (JwtService, AuthServiceImpl)
        ├── Procurement & SoD (PurchaseRequisitionServiceImpl)
        ├── Finance & ±2% 3-Way Match (FinanceEnhancementController)
        ├── Outbox Relay & SSE/Gmail (OutboxRelayService, SseNotificationHub)
        └── S3 Storage (Java 21 AWS SigV4 Client)
        │
        ▼
PostgreSQL (Smart_Eps · Flyway V1–V41)
```

---

## Technology Stack

| Layer | Technologies Used |
|---|---|
| **Frontend** | React 19, Vite, React Router, Axios, Lucide React, unified `src/index.css` design system |
| **Backend** | Java 21, Spring Boot 3.5.4, Spring Security, Spring Data JPA, Spring Mail |
| **Database** | PostgreSQL (`Smart_Eps`), Flyway Migrations (`V1`–`V41`) |
| **Object Storage** | S3-Compatible Object Storage (Java 21 AWS SigV4) |
| **Security & Auth** | Stateless JWT Access Tokens, `httpOnly` `eps_refresh_token` Cookies, BCrypt, `@PreAuthorize` RBAC, 5-attempt lockout |
| **Messaging & Real-Time** | Transactional Outbox (`FOR UPDATE SKIP LOCKED`), `processed_event` Idempotency, Server-Sent Events (`/api/notifications/stream`), Gmail / Mailhog SMTP |
| **Deployment & Config** | Vercel (`eps_frontend/vercel.json` SPA rewrites), CORS (`https://*.vercel.app`), `.env` environment variables |

---

##  Quick Start

### 1. Backend (`eps_backend`)
Configure your environment variables (`.env` / system env) for PostgreSQL, JWT secret, SMTP, and S3 storage, then run:
```powershell
cd eps_backend
.\mvnw.cmd spring-boot:run
```

### 2. Frontend (`eps_frontend`)
```powershell
cd eps_frontend
npm install
npm run dev
```
Open `http://localhost:5173/`.

---

##  Documentation

- **[COMPLETE_PROJECT_DOCUMENTATION.md](./COMPLETE_PROJECT_DOCUMENTATION.md)** — Full system specification, stack, security, Neon DB/S3, and deployment
- **[ARCHITECTURE_AND_FLOWS.md](./ARCHITECTURE_AND_FLOWS.md)** — Detailed architecture and sequence flows
- **[DEMO_LOGINS.md](./DEMO_LOGINS.md)** — Demo account reference (for `VITE_DEMO_MODE=true`)
