# Commerce Order Console

A browser-based console for store operations teams to create, find, and manage orders — built for the **Fynd Hiring Hackathon 2026, Full Stack Developer (SDE 1) track**.

Replaces the "take orders over the phone and track in a spreadsheet" workflow with a single UI that enforces fulfilment rules, keeps stock consistent, and surfaces mistakes before they become fulfilment failures.

---

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Backend | Java 21 · Spring Boot 3.3.4 · Spring Data JPA · Jakarta Validation · Lombok | Stable, familiar, well-suited to transactional business logic |
| Database | H2 (file-based) | Zero-config, file-based so data survives app restart as required |
| Frontend | React 18 · TypeScript 5 · Vite 5 · React Router 6 · Axios | Fast dev loop, type-safe API contracts |
| Tests | JUnit 5 · Spring Boot Test · AssertJ · H2 in-memory | Standard Spring testing stack |

No cloud deploy required (per use case); runs entirely locally.

---

## Quick start

**Prerequisites**
- Java 21 (Temurin recommended)
- Maven 3.9+
- Node.js 20+ and npm

### 1. Backend — Spring Boot (port 8080)

```bash
cd backend
mvn spring-boot:run
```

Wait for `Started OrderconsoleApplication in X seconds`. The first run auto-seeds 5 products (including one out-of-stock item) and creates a file-based H2 database at `backend/data/orderconsole.mv.db`.

Verify it's up:
```bash
curl http://localhost:8080/api/products
```

Expect a JSON array of 5 products.

**Optional:** Inspect the DB at `http://localhost:8080/h2-console`
- JDBC URL: `jdbc:h2:file:./data/orderconsole;AUTO_SERVER=TRUE`
- User: `sa` · Password: (blank)

### 2. Frontend — React + Vite (port 5173)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

Vite is configured to proxy `/api/*` to the backend on `:8080`, so the UI works out of the box.

### 3. Running the test suite

```bash
cd backend
mvn test
```

Expected output: `Tests run: 4, Failures: 0, Errors: 0, Skipped: 0 · BUILD SUCCESS`

---

## Project structure

```
fynd-commerce-order-console/
├── backend/
│   └── src/
│       ├── main/java/com/fynd/orderconsole/
│       │   ├── OrderconsoleApplication.java
│       │   ├── entity/      Product · Order · OrderItem · OrderStatus
│       │   ├── repository/  ProductRepository · OrderRepository
│       │   ├── service/     OrderService (core business logic)
│       │   ├── controller/  ProductController · OrderController
│       │   ├── dto/         Request + response records
│       │   ├── exception/   BusinessException · GlobalExceptionHandler
│       │   └── config/      DataSeeder
│       ├── main/resources/
│       │   └── application.properties
│       └── test/
│           ├── java/.../OrderServiceIntegrationTest.java
│           └── resources/application-test.properties
└── frontend/
    └── src/
        ├── App.tsx          Router shell
        ├── api/client.ts    Axios + typed API functions
        ├── types/index.ts   TS types mirroring backend DTOs
        ├── components/      Navigation · StatusBadge · ErrorBanner · Spinner
        └── pages/           CataloguePage · OrdersPage · OrderDetailPage
```

---

## API surface

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/products` | List catalogue with current stock |
| POST | `/api/orders` | Create order (atomic multi-item stock deduction) |
| GET | `/api/orders` | List orders; supports `?search=<ref>` and `?status=<enum>` |
| GET | `/api/orders/{id}` | Fetch order detail with line items |
| POST | `/api/orders/{id}/transition` | Apply `PACK`, `SHIP`, or `CANCEL` action |

All errors return a structured JSON body:
```json
{
  "timestamp": "2026-11-28T06:00:00Z",
  "status": 409,
  "code": "INSUFFICIENT_STOCK",
  "message": "Product 'Canvas Sneakers' has 5 in stock, requested 7"
}
```

---

## Key design decisions

### 1. `@Transactional` on `createOrder`
All-or-nothing by design. If any line item fails stock validation, the entire transaction rolls back — no partial deductions, no orphaned order rows. This is the correctness anchor behind the use case requirement *"If one item in a multi-item order is unavailable, reject the whole order and leave all stock unchanged."*

### 2. Validate ALL items BEFORE deducting ANY
The service loops over all line items checking stock first. Only once every item passes does it mutate anything. This ordering (validate → mutate) is what makes rollback-free rejection possible.

### 3. `@Version` on `Product` for optimistic locking
Prevents lost-update race conditions when two concurrent orders attempt to deduct the same product. The second save throws `ObjectOptimisticLockingFailureException` and the client can retry.

### 4. `priceAtOrder` snapshot on `OrderItem`
Freezes the catalogue price at order creation time. If a product's price changes later, historical orders still reflect what the customer originally agreed to.

### 5. Idempotent cancel
`cancelOrder` returns early if the order is already `CANCELLED`, so a second cancellation is a safe no-op and does **not** restore stock a second time. This maps directly to the use case requirement *"restore it exactly once on cancellation."*

### 6. Server-side state machine enforcement
Transition validation lives in `OrderService.transition()`, not in the UI. Valid moves: `PLACED → PACKED`, `PACKED → SHIPPED`, `PLACED|PACKED → CANCELLED`. Everything else returns `409 INVALID_TRANSITION`, even if a client POSTs directly to the API.

### 7. Monetary values use `BigDecimal`, never `double`
Floating-point rounding is unacceptable for money. All prices and totals use `BigDecimal` end-to-end.

### 8. UI defense-in-depth (not a substitute for backend validation)
The catalogue UI blocks cart quantities above visible stock and surfaces a warning. This is a UX convenience — the backend remains the authority and still rejects invalid requests.

---

## Use case requirements — how each is satisfied

| Fynd requirement | Implementation |
|---|---|
| **Create orders** with catalogue + stock | `GET /api/products` + Catalogue page; multi-item cart with live total |
| **Find orders** with search + status filter + detail view | `GET /api/orders?search=&status=` + `GET /api/orders/{id}`; OrdersPage + OrderDetailPage |
| **State machine** PLACED → PACKED → SHIPPED; cancel from PLACED/PACKED only; reject skipped transitions server-side | `POST /api/orders/{id}/transition` with enum validation in `OrderService.transition()` |
| **Keep data consistent** — deduct on place, restore exactly once on cancel, reject whole multi-item order if any line unavailable, survive restart | `@Transactional` boundary + idempotent cancel + H2 file-based persistence |
| **Catalogue ≥ 5 products including 1 out-of-stock** | `DataSeeder` populates on first startup; "Limited Edition Watch" seeded with stock = 0 |

### Explicit acceptance examples from the use case

Both pass end-to-end:

1. *"Product A has 5 units and B has 0. An order for 2 of A and 1 of B fails; A still has 5 and no order is created."* — Covered by `shouldRejectMultiItemOrderIfAnyItemLacksStockAndLeaveStockUnchanged` (test 2).
2. *"Place an order for 2 of A, then cancel it. Stock is restored to 5. Repeating the cancellation must not increase it again."* — Covered by the idempotent-cancel implementation in `OrderService.cancelOrder()`; verified manually in the demo flow.

---

## Testing

### Automated — 3 integration tests (all required by Fynd)

Run with `mvn test` from `backend/`.

| Test | Verifies |
|---|---|
| `shouldCreateOrderAndDeductStock` | Happy path — stock deducted correctly, order persists with PLACED status, totals correct |
| `shouldRejectMultiItemOrderIfAnyItemLacksStockAndLeaveStockUnchanged` | Atomicity — exception thrown, NO stock mutation on any line, NO order persisted |
| `shouldRejectInvalidStateTransition` | Server-side state machine — PLACED cannot jump directly to SHIPPED; status unchanged after rejection |

Tests use `@SpringBootTest` with `application-test.properties` → in-memory H2, so the dev database file is never touched.

### Manual — end-to-end flows verified

| Flow | Verified |
|---|---|
| Catalogue loads with 5 products, out-of-stock item marked | ✅ |
| Add to cart, quantity limits respected, place order redirects to detail | ✅ |
| Order detail shows line items, snapshot price, total | ✅ |
| PACK → SHIP sequence, buttons enable/disable correctly | ✅ |
| Direct cancel from PLACED restores stock | ✅ |
| Second cancel on same order is a no-op (idempotency) | ✅ |
| Multi-item order with one out-of-stock line is rejected and no stock changes | ✅ |
| Orders list search by reference, filter by status, clear filters | ✅ |
| Data survives backend restart (orders + stock persisted in `data/orderconsole.mv.db`) | ✅ |

---

## Assumptions

1. **Single-tenant, single-node.** No multi-store or multi-tenant isolation. H2 file-based storage is adequate for a hackathon demo; production would use Postgres.
2. **No authentication.** The use case explicitly stated no login required.
3. **Optimistic concurrency control.** I used `@Version` on `Product` instead of pessimistic row-level locking. For very high concurrency (hundreds of concurrent orders on the same SKU), pessimistic locking might be more appropriate; for store-ops volume it is unnecessary overhead.
4. **Prices in INR.** The UI renders `₹` prefixes; no multi-currency support.
5. **Order references** are `ORD-` + 8-character uppercase UUID prefix. Collision probability is negligible at store-ops scale.
6. **Quantities are integers**, not fractional units. A cart item cannot be 1.5 of a product.
7. **Catalogue stock is a simple counter.** No separate "reserved vs available" split. Stock deducts immediately on order placement.

---

## Known gaps / what was NOT tested

**Intentional scope cuts:**
- **UI unit tests.** Jest/Vitest tests for React components were not added. Manual end-to-end against a live backend was prioritised.
- **Load / concurrency tests.** No stress testing of racing orders on the same product. The optimistic-lock behaviour is theoretically correct and would be the first production hardening target.
- **Pagination on orders list.** At demo-scale (tens of orders) full fetch is fine; at scale a cursor-based paginator and index on `(status, created_at desc)` would be needed.
- **Structured logging / metrics.** No SLF4J MDC or Micrometer wiring. Production-worthy but out of scope for 24-hour build.
- **Pessimistic locking variant.** Optimistic lock is in place; no benchmarking was done to confirm it suffices under peak load.
- **Authorisation / audit trail.** No actor identity captured on transitions. Would be mandatory for a real ops console.
- **Internationalisation.** English-only UI, INR-only currency.
- **Accessibility audit.** Basic semantic HTML and focus outlines are in place; no screen-reader testing was done.

**If I had more time, in priority order:**
1. React component tests for `CataloguePage` cart logic + `OrderDetailPage` transition buttons
2. A `POST /api/orders` concurrency stress test (two threads racing on the last unit) — asserts exactly one succeeds
3. Pagination + status index on orders list
4. Request/response logging + correlation IDs
5. Actor identity + audit log on transitions
6. Containerise with Docker Compose for one-command spin-up

---

## No credentials, personal data, or proprietary code

Per the submission rules, this repository contains only synthetic seed data (5 fictional product names, placeholder prices) and no secrets, API keys, or personal information.

---

## Author

**Param Jagani** — Software Engineer
Submission for Fynd Hiring Hackathon 2026, Full Stack Developer (SDE 1) track.
