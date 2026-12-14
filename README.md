# InventoryPro — Full-Stack Inventory Management System

Spring Boot 3 + React 18 + MySQL · Production-grade architecture

---

## 🗂 Project Structure

```
inventory-system/
├── backend/          ← Spring Boot 3.2, Java 17
│   ├── pom.xml
│   └── src/main/java/com/inventory/
│       ├── config/        SecurityConfig, JpaConfig, DataInitializer
│       ├── controller/    8 REST controllers
│       ├── dto/           Request + Response DTOs
│       ├── entity/        7 JPA entities
│       ├── enums/         Role, TransactionType, InvoiceStatus
│       ├── exception/     Global handler + custom exceptions
│       ├── repository/    6 Spring Data JPA repositories
│       ├── security/      JwtService, JwtAuthenticationFilter
│       ├── service/impl/  8 service classes
│       └── util/          PdfGeneratorService
└── frontend/         ← React 18, Vite, Recharts
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/           Axios instance + all service modules
        ├── components/    Layout, ProtectedRoute
        ├── context/       AuthContext (JWT)
        └── pages/         Dashboard, Products, Invoices, Inventory,
                           Customers, Suppliers, Reports, Login
```

---

## ⚙️ Prerequisites

| Tool | Version |
|------|---------|
| Java | 17+ |
| Maven | 3.8+ |
| Node.js | 18+ |
| MySQL | 8.0+ |

---

## 🚀 Quick Start

### 1 — MySQL Setup

```sql
-- Log into MySQL and run:
CREATE DATABASE inventory_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'inventory'@'localhost' IDENTIFIED BY 'inventory123';
GRANT ALL PRIVILEGES ON inventory_db.* TO 'inventory'@'localhost';
FLUSH PRIVILEGES;
```

Or use root (update application.properties accordingly).

### 2 — Backend Configuration

Edit `backend/src/main/resources/application.properties`:

```properties
# Change these to match your MySQL setup
spring.datasource.url=jdbc:mysql://localhost:3306/inventory_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true
spring.datasource.username=root
spring.datasource.password=YOUR_PASSWORD
```

### 3 — Run the Backend

```bash
cd backend
mvn clean install -DskipTests
mvn spring-boot:run
```

The API starts at **http://localhost:8080**

On first run, `DataInitializer` seeds:
- 2 users, 4 categories, 3 suppliers, 8 products, 4 customers

### 4 — Run the Frontend

```bash
cd frontend
npm install
npm run dev
```

The app opens at **http://localhost:3000**

---

## 🔐 Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@inventory.com | admin123 |
| Staff | staff@inventory.com | staff123 |

---

## 📡 API Reference

### Auth
```
POST /api/auth/login          → { accessToken, refreshToken, role, ... }
POST /api/auth/register       → ADMIN only
```

### Products
```
GET    /api/products?search=&categoryId=&supplierId=&page=&size=&sortBy=&sortDir=
GET    /api/products/{id}
GET    /api/products/low-stock
POST   /api/products          ADMIN only
PUT    /api/products/{id}     ADMIN only
PATCH  /api/products/{id}/threshold  ADMIN only
DELETE /api/products/{id}     ADMIN only (soft delete)
```

### Invoices
```
POST   /api/invoices          Creates invoice + deducts stock atomically
GET    /api/invoices?status=&customerId=&from=&to=&page=&size=
GET    /api/invoices/{id}
PATCH  /api/invoices/{id}/status  { "status": "PAID" | "CANCELLED" }  ADMIN only
GET    /api/invoices/{id}/pdf     Downloads PDF
```

### Inventory (Stock Ledger)
```
POST /api/inventory/stock-in        { productId, quantity, notes }
POST /api/inventory/adjust          { productId, quantity, type, notes }  ADMIN only
GET  /api/inventory/transactions?productId=&type=&from=&to=&page=&size=
GET  /api/inventory/transactions/{productId}
```

### Other
```
GET  /api/suppliers
GET  /api/customers?search=&page=&size=
GET  /api/categories
GET  /api/dashboard/summary         Cached 5 minutes
GET  /api/reports/export/invoices?from=&to=    → CSV download
GET  /api/reports/export/inventory             → CSV download
```

---

## 🏗 Architecture

```
HTTP Request
    ↓
Controller       (validates input, maps to/from DTOs)
    ↓
Service          (@Transactional business logic, orchestration)
    ↓
Repository       (JPA queries, pessimistic locking)
    ↓
Entity / MySQL
```

### Key Design Decisions

**Ledger-based stock** — `inventory_transactions` is append-only. Stock changes are never
applied directly; every deduction/addition writes a new row with `stock_before` and `stock_after`.
This gives a full audit trail and lets you reconstruct any past state.

**Atomic invoice creation** — `InvoiceService.create()` runs inside a single
`@Transactional(isolation = READ_COMMITTED)` block. It acquires pessimistic locks
(`SELECT … FOR UPDATE`) on all products before validating stock, then deducts and writes
the ledger — all or nothing.

**Role-based access** — `@PreAuthorize("hasRole('ADMIN')")` on every mutating endpoint.
Staff can read everything and create invoices/customers; only Admin can create/edit/delete
products, adjust stock manually, and cancel invoices.

**Dashboard caching** — `@Cacheable("dashboard-summary")` backed by Caffeine with a
5-minute TTL, avoiding expensive aggregation queries on every page load.

**Soft deletes** — Products and Suppliers have an `is_active` flag. Deleting sets it to
false so historical invoices and ledger entries remain consistent.

---

## 🧠 Key Interview Talking Points

1. **Why a ledger instead of UPDATE stock SET qty = qty - N?**
   Audit trail, point-in-time reconstruction, idempotent replays.

2. **How do you prevent negative stock under concurrency?**
   `SELECT ... FOR UPDATE` acquires a row-level lock. Two concurrent transactions
   serialise at the DB level — the second one waits until the first commits.

3. **What if the server crashes mid-invoice?**
   The entire invoice creation (insert invoice + insert line items + deduct stock + write
   ledger) is one `@Transactional` unit. A crash before commit rolls everything back.

4. **Why store tax_rate on the invoice row?**
   GST rates change over time. Historical invoices must always show the rate that applied
   when they were created, not today's rate.

5. **How is the invoice number race-condition safe?**
   Currently uses `count() + 1001` as a simple sequence. For production, replace with a
   MySQL `AUTO_INCREMENT` sequence table or stored procedure.

---

## 🎁 Features Summary

| Feature | Status |
|---------|--------|
| JWT auth (access + refresh) | ✅ |
| Role-based access (Admin/Staff) | ✅ |
| Product CRUD with soft delete | ✅ |
| Category & Supplier management | ✅ |
| Stock ledger (append-only) | ✅ |
| Invoice creation (atomic + pessimistic lock) | ✅ |
| GST calculation with per-item discounts | ✅ |
| Invoice PDF download (iText) | ✅ |
| Invoice status workflow (Pending→Paid/Cancelled) | ✅ |
| Stock reversal on invoice cancellation | ✅ |
| Low stock alerts (scheduled, every 15 min) | ✅ |
| Dashboard with charts (Recharts) | ✅ |
| Caffeine cache on dashboard (5 min TTL) | ✅ |
| CSV export — invoices + inventory | ✅ |
| Search + filter + pagination everywhere | ✅ |
| Data seeder (users, products, customers) | ✅ |
| Global exception handler + custom exceptions | ✅ |
| Optimistic locking (@Version on Product) | ✅ |
