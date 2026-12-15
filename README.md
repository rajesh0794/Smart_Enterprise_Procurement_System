# Smart Procurement & Purchase Order Management System

An end-to-end, role-based web platform to raise, approve, fulfil, and pay for procurement requests across **User**, **Admin**, and **Supplier** workflows.

## Tech Stack
- **Frontend:** React, Vite, React Router, Axios, Recharts, lucide-react, Context API
- **Backend:** Java, Spring Boot, Spring Web MVC, Spring Data JPA, Spring Security + JWT, Spring Mail (SMTP), Lombok
- **Database & Tools:** MySQL, Hibernate ORM, Maven, REST/JSON, CSV Export, Git

## Core Modules
- **User (Employee):** Register/login, raise purchase requests with auto-calculated totals and justification, track approval and live supplier delivery status, and submit ratings/feedback once delivered.
- **Admin (Manager):** Review requests, approve/reject with remarks, process payments (UPI/bank) and purchase orders, track order lifecycles, and export request/payment CSV reports.
- **Supplier (Vendor):** Onboard with GST, TIN, bank, and UPI details; log in; view assigned orders and received payments; and update real-time delivery status (`PENDING`, `ACTIVE`, `INACTIVE`, `BLOCKED`).

## Key Capabilities
- **JWT Security & RBAC:** Stateless token authentication and role-separated dashboards/endpoints.
- **End-to-End Flow:** Request → Approval/Rejection → Payment & PO → Delivery Updates → Post-Delivery Rating.
- **Notifications & Reporting:** Automated SMTP email alerts on status changes plus CSV exports for requests, payments, and supplier history.
```[cite: 1]

Would you like to expand this with setup instructions, environment variables, or API endpoint tables?
