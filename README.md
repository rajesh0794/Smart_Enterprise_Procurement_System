# Smart Enterprise Procurement System (EPS / Procure Flow)

> A governed, auditable, role-isolated and **event-driven** procurement platform that replaces ad-hoc email and spreadsheet purchasing with a controlled 6-stage pipeline, from requisition to payout. Business events flow through a **Transactional Outbox into Apache Kafka**, with Redis caching and a fully containerized dev stack.

**Infosys Springboard Virtual Internship Project**

![Internship](https://img.shields.io/badge/Infosys-Springboard%20Internship-007CC3)
![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5.4-brightgreen)
![React](https://img.shields.io/badge/React-19-61DAFB)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Flyway%20V1--V41-336791)
![Kafka](https://img.shields.io/badge/Apache%20Kafka-3.8-231F20)
![Redis](https://img.shields.io/badge/Redis-7-DC382D)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED)

## Table of Contents
0. [Problem Statement](#0-problem-statement)
1. [Our Solution](#1-our-solution)
2. [Key Features](#2-key-features)
3. [Technology Stack](#3-technology-stack)
4. [System Architecture](#4-system-architecture)
5. [How It Works](#5-how-it-works)
6. [Security & Governance](#6-security--governance)
7. [Project Structure](#7-project-structure)

---

## 0. Problem Statement

In many organizations, purchasing still runs on emails, chats and spreadsheets. This causes:

- **No accountability:** nobody can prove who approved what, and when.
- **Policy violations:** employees can approve or pay for their own requests (no Separation of Duties).
- **Budget leakage:** spending is not checked against available budgets before orders are placed.
- **Invoice fraud and errors:** invoices are paid without verifying them against the purchase order and goods actually received.
- **Poor visibility:** requesters, suppliers and warehouses have no shared, real-time view of an order's status.
- **Weak audit trail:** auditors cannot reconstruct a purchase end to end.

---

## 1. Our Solution

**EPS** is a full-stack procurement platform that enforces a **governed, multi-level approval pipeline** with built-in controls:

| Problem | How EPS solves it |
|---|---|
| No accountability | Immutable audit logs and approval history for every action |
| Self-approval | **Separation of Duties (SoD)** enforced server-side: requesters cannot approve their own requisitions or release their own payouts |
| Budget leakage | Finance verifies budget availability and reserves funds before final approval |
| Invoice errors / fraud | **±2% Three-Way Match** (PO vs. Goods Receipt vs. Invoice) |
| Poor visibility | **Transactional Outbox + Server-Sent Events + Email** deliver reliable real-time notifications |
| Weak access control | **8 enterprise roles**, each with an isolated portal, enforced with `@PreAuthorize` |

---

## 2. Key Features

- **8 role-isolated portals:** `EMPLOYEE`, `MANAGER`, `FINANCE`, `PROCUREMENT_HEAD`, `WAREHOUSE`, `AUDITOR`, `ADMIN`, `SUPPLIER`
- **3-level approval chain:** Manager (L1), Finance (L2), Procurement Head (L3)
- **Separation of Duties** on approvals and payouts
- **±2% Three-Way Invoice Matching**
- **JWT access tokens + HttpOnly refresh-token cookie**, BCrypt hashing, 5-attempt account lockout
- **Transactional Outbox pattern** with idempotent event processing (no lost or duplicate notifications)
- **Event streaming with Apache Kafka:** the outbox relay publishes domain events to Kafka topics, decoupling the core API from notification, email and audit consumers
- **Redis caching** for frequently read data (catalog, dashboards) to cut database load
- **Real-time notifications** over SSE, plus Gmail/Mailhog SMTP email
- **Docker Compose dev stack:** PostgreSQL 16, Redis 7, Kafka 3.8 (KRaft, no ZooKeeper) and Mailhog start with one command
- **S3-compatible object storage** for attachments, invoices and receipts (zero-dependency AWS SigV4)
- **Image-free catalog and cart** for fast requisition entry
- **Supplier workflow:** accept PO, update dispatch milestones, upload invoices
- **Auditor view** of immutable audit logs and compliance metrics
- **Light/dark theme** with a single unified design system

---

## 3. Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite, Lucide React icons, single unified `src/index.css` |
| **Backend** | Java 21, Spring Boot 3.5.4, Spring Security, Spring Data JPA, Spring Mail |
| **Database** | PostgreSQL (Neon), Flyway migrations `V1`–`V41` |
| **Object Storage** | Neon S3-compatible storage (`NeonS3StorageService`, Java 21 AWS SigV4) |
| **Security** | Stateless JWT, `httpOnly` `eps_refresh_token` cookie, BCrypt, account lockout |
| **Messaging / Streaming** | Transactional Outbox (`FOR UPDATE SKIP LOCKED`), **Apache Kafka 3.8 (KRaft)**, `processed_event` idempotent consumers |
| **Real-time / Email** | Server-Sent Events (SSE), Gmail / Mailhog SMTP |
| **Caching** | Redis 7 |
| **Containers** | Docker Compose (PostgreSQL 16, Redis 7, Kafka 3.8, Mailhog) |
| **Deployment** | Vercel (frontend, SPA rewrites), environment-based secrets |

---

## 4. System Architecture

```mermaid
flowchart TB
    UI["React 19 + Vite (Vercel / localhost:5173)\nSplit-Screen Auth · 8 Role Portals · Unified index.css"]
    API["Spring Boot 3.5.4 REST API (Java 21)\nSpring Security + JWTFilter + @PreAuthorize"]
    AUTH["Auth & RBAC\nJwtService · AuthServiceImpl · AdminAuthController"]
    PROC["Procurement & SoD\nPurchaseRequisitionServiceImpl · Catalog · Cart"]
    FIN["Finance & 3-Way Match\nFinanceEnhancementController (±2% Tolerance)"]
    OUTBOX["Outbox Relay\nOutboxRelayService (@Scheduled)"]
    KAFKA{{"Apache Kafka (KRaft)\nDomain event topics"}}
    CONS["Event Consumers\nNotification · Email · Audit (idempotent)"]
    SSE["SSE Hub & Email\nSseNotificationHub · Gmail/Mailhog SMTP"]
    REDIS[("Redis 7\nCache")]
    S3["S3-Compatible Storage\nJava 21 AWS SigV4 · StorageController"]
    DB[("PostgreSQL (Smart_Eps)\nFlyway V1–V41 · outbox_event · processed_event")]

    UI -->|"JWT Bearer + HttpOnly Cookie + SSE"| API
    API --> AUTH
    API --> PROC
    API --> FIN
    API --> OUTBOX
    API --> S3
    API --> REDIS
    OUTBOX --> KAFKA
    KAFKA --> CONS
    CONS --> SSE
    CONS --> DB
    SSE -->|"SSE push"| UI
    AUTH --> DB
    PROC --> DB
    FIN --> DB
    OUTBOX --> DB
```

**Components**

| Component | Responsibility |
|---|---|
| **Auth & RBAC** | Login, token issuance, role enforcement (`JwtService`, `AuthServiceImpl`) |
| **Procurement & SoD** | Catalog, cart, requisitions, multi-level approvals (`PurchaseRequisitionServiceImpl`) |
| **Finance & 3-Way Match** | Budget checks, invoice matching, payouts (`FinanceEnhancementController`, `PaymentGatewayServiceImpl`) |
| **Outbox Relay** | Reads unsent `outbox_event` rows and publishes them to Kafka (`OutboxRelayService`) |
| **Kafka & Consumers** | Durable, decoupled event streaming; consumers create notifications, send email and write audit records |
| **SSE Hub & Email** | Live push to browsers and SMTP email (`SseNotificationHub`) |
| **Redis** | Cache for hot read paths such as catalog and dashboards |
| **Storage** | Signed upload/download of attachments, invoices, receipts (`StorageController`) |

---

## 5. How It Works

### 5.1 Authentication & Portal Routing

1. **Role selection** on `LoginPage.jsx`:
   - Workspace roles (`EMPLOYEE`, `MANAGER`, `FINANCE`, `PROCUREMENT_HEAD`, `WAREHOUSE`, `AUDITOR`) call `POST /api/auth/login`
   - `ADMIN` calls `POST /api/admin/auth/login`
   - `SUPPLIER` calls `POST /api/auth/supplier/login`
2. **Token issuance:** the backend validates the BCrypt password (with 5-attempt lockout) and returns a short-lived **JWT access token** plus an **`httpOnly` `eps_refresh_token` cookie**.
3. **Portal routing:** the UI opens the portal that matches the user's role. Every API call is re-checked server-side with `@PreAuthorize`.
4. **Demo mode:** `src/config/demoAccounts.js` is imported dynamically **only** when `VITE_DEMO_MODE=true`, so demo credentials never ship in production builds.

### 5.2 End-to-End 6-Stage Procurement Flow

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

| Stage | Actor | What happens |
|---|---|---|
| 1 | **Employee** | Browses the catalog, adds items to the cart, submits a Purchase Requisition |
| 2 | **Manager (L1)** | Approves or rejects department requests; cannot approve their own |
| 3 | **Finance (L2)** | Verifies budget, reserves funds, runs the **±2% Three-Way Match** (PO vs. GRN vs. Invoice) |
| 4 | **Procurement Head (L3)** | Gives final executive sign-off and converts the requisition to a Purchase Order |
| 5 | **Supplier** | Accepts the PO, updates dispatch/shipment milestones, uploads invoices |
| 6 | **Warehouse & Auditor** | Warehouse confirms Goods Receipt (GRN); Auditor reviews immutable audit logs and compliance metrics |

After the match passes and goods are received, **Finance disburses the payout**. The original requester is blocked from initiating or confirming it.

### 5.3 Transactional Outbox, Kafka & Real-Time Notifications

```mermaid
flowchart LR
    A["Business action\n(approve, PO, GRN, payout)"] --> B[("PostgreSQL\nstate + outbox_event\n(one transaction)")]
    B --> C["OutboxRelayService\nFOR UPDATE SKIP LOCKED"]
    C --> D{{"Kafka topic"}}
    D --> E["Notification consumer"]
    D --> F["Email consumer"]
    D --> G["Audit consumer"]
    E --> H["notification table + SSE push"]
    F --> I["Gmail / Mailhog SMTP"]
    G --> J["audit_log"]
```

1. Business events (requisition submitted/approved/rejected, PO issued, GRN confirmed, payout completed) write an `outbox_event` row **in the same PostgreSQL transaction** as the state change, so no event can be lost.
2. `OutboxRelayService` (`@Scheduled`) polls unsent rows using `SELECT ... FOR UPDATE SKIP LOCKED` (safe with multiple instances) and **publishes them to Kafka**, then marks them sent.
3. Kafka consumers process each event independently. They are **idempotent**: duplicates are dropped via `processed_event`.
4. Consumers save the `notification`, push it live to connected clients over **SSE** (`GET /api/notifications/stream`), send email through **Gmail / Mailhog SMTP**, and record audit entries.
5. If a consumer is down, events wait in Kafka and are processed when it recovers, so the core procurement API is never blocked by notification or email failures.

### 5.4 Caching with Redis

Frequently read, rarely changing data (product catalog, dashboard aggregates) is cached in Redis and evicted when the underlying data changes, which keeps the portals fast under load.

### 5.5 Running the Full Stack with Docker Compose

```bash
docker compose up -d   # PostgreSQL 16, Redis 7, Kafka 3.8 (KRaft), Mailhog
```

---

## 6. Security & Governance

- **Authentication:** short-lived JWT access token and `httpOnly` refresh-token cookie.
- **RBAC:** enforced server-side with `@PreAuthorize` on controllers, never by UI tabs alone.
- **Separation of Duties:**
  - Requesters cannot approve their own requisitions.
  - Stage 1 is restricted to `MANAGER`, Stage 2 to `FINANCE`, Stage 3 to `PROCUREMENT_HEAD`.
  - Payout initiation/confirmation (`PaymentGatewayServiceImpl`) blocks the original requester.
- **Account protection:** BCrypt hashing and automatic lockout after 5 failed attempts.
- **Secrets:** database credentials, JWT secrets, SMTP and S3 keys come from environment variables; `.env` is git-ignored.

---

## 7. Project Structure

```text
Smart_Enterprise_Procurement_System/
├── README.md
├── docker-compose.yml           # PostgreSQL, Redis, Kafka (KRaft), Mailhog
├── eps_backend/                 # Spring Boot 3.5.4 REST API
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/eps/        # config, controller, dto, entity, exception, repository, service
│       └── resources/
│           ├── application.properties
│           └── db/migration/    # Flyway V1–V41
└── eps_frontend/                # React 19 + Vite SPA
    ├── index.html
    ├── vercel.json              # SPA rewrites
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css            # Unified design system
        ├── assets/              # logo.svg, favicon.svg
        ├── components/
        ├── features/            # auth, catalog, dashboard, role portals
        ├── config/              # demoAccounts.js (demo mode only)
        └── services/            # API client
```
