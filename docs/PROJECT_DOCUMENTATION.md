# Complete Project Documentation — BookEase Appointment Booking System

## 1. System Architecture

BookEase follows a standard **3-Tier Client-Server Layered Architecture**:

```mermaid
flowchart LR
    UI["React.js Frontend (SPA)\nPort 5173 | Axios + Router"] -->|"REST JSON + Bearer JWT"| SEC["Spring Security Filter Chain\nJwtAuthenticationFilter"]
    SEC --> CTRL["Controller Layer\n(@RestController + @Valid)"]
    CTRL --> SVC["Service Layer\n(@Service + @Transactional)"]
    SVC --> REPO["Repository Layer\n(Spring Data JPA + Locks)"]
    REPO --> DB[("MySQL 8.0 Database\nappointment_booking_db")]
```

### Layer Responsibilities
- **Controller Layer**: Receives HTTP requests, validates DTOs (`@Valid`), extracts authenticated user identity, and returns proper HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`).
- **Service Layer**: Enforces business rules, status transitions, authorization ownership checks, slot locking, and DTO mapping.
- **Repository Layer**: Executes parameterized JPQL and derived SQL queries via Spring Data JPA / Hibernate, including pessimistic row locks for double-booking safety.
- **Security Layer**: Validates JWT HMAC-SHA256 signatures, loads user authorities, enforces stateless sessions, and hashes passwords with BCrypt.
- **Exception Layer**: `GlobalExceptionHandler` (`@RestControllerAdvice`) returns uniform JSON error payloads without ever exposing stack traces.

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    ROLES ||--o{ USERS : "assigns"
    USERS ||--o| PROVIDERS : "extends"
    PROVIDERS ||--o{ PROVIDER_SERVICES : "offers"
    SERVICES ||--o{ PROVIDER_SERVICES : "linked_to"
    PROVIDERS ||--o{ AVAILABILITY : "defines"
    USERS ||--o{ APPOINTMENTS : "books (customer)"
    PROVIDERS ||--o{ APPOINTMENTS : "receives"
    SERVICES ||--o{ APPOINTMENTS : "scheduled_for"
    AVAILABILITY ||--o{ APPOINTMENTS : "reserves"

    ROLES {
        bigint id PK
        varchar name UK
        varchar description
    }

    USERS {
        bigint id PK
        varchar full_name
        varchar email UK
        varchar password
        varchar phone
        varchar address
        bigint role_id FK
        boolean active
        timestamp created_at
        timestamp updated_at
    }

    PROVIDERS {
        bigint id PK
        bigint user_id FK, UK
        varchar specialization
        text bio
        int experience_years
        varchar qualification
        varchar clinic_name
        varchar address
        varchar city
        decimal consultation_fee
        enum status
        decimal rating
    }

    SERVICES {
        bigint id PK
        varchar name UK
        varchar category
        text description
        int duration_minutes
        decimal base_price
        boolean active
    }

    PROVIDER_SERVICES {
        bigint id PK
        bigint provider_id FK
        bigint service_id FK
        decimal custom_price
        int custom_duration_minutes
    }

    AVAILABILITY {
        bigint id PK
        bigint provider_id FK
        date available_date
        time start_time
        time end_time
        boolean is_booked
    }

    APPOINTMENTS {
        bigint id PK
        varchar booking_reference UK
        bigint customer_id FK
        bigint provider_id FK
        bigint service_id FK
        bigint availability_id FK
        date appointment_date
        time start_time
        time end_time
        enum status
        text notes
        varchar cancellation_reason
        decimal total_fee
    }
```

---

## 3. Data Flow Diagrams (DFD)

### Level 0 DFD (Context Diagram)
```mermaid
flowchart LR
    C["Customer"] -->|"Browse, Register, Book, Cancel"| SYS["BookEase Appointment Booking System"]
    SYS -->|"Slots, Confirmations, History"| C
    P["Service Provider"] -->|"Services, Availability, Status Updates"| SYS
    SYS -->|"Bookings, Customer Info, Stats"| P
    A["Administrator"] -->|"Approvals, Users, Roles, Services CRUD"| SYS
    SYS -->|"Analytics, Reports, Logs"| A
```

### Level 1 DFD (Booking & Cancellation Core Flow)
```mermaid
flowchart TD
    U["Authenticated Customer"] -->|"1. Select Service & Provider"| P1["Catalog Search Process"]
    P1 -->|"Read"| D1[("providers / services")]
    P1 -->|"2. Select Date"| P2["Availability Lookup"]
    P2 -->|"Query is_booked=false"| D2[("availability")]
    P2 -->|"3. Submit Booking Request"| P3["Transactional Booking Engine"]
    P3 -->|"PESSIMISTIC_WRITE lock"| D2
    P3 -->|"Insert PENDING + Booking Ref"| D3[("appointments")]
    P3 -->|"Set is_booked=true"| D2
    U -->|"4. Cancel Request"| P4["Cancellation & Slot Release"]
    P4 -->|"Update status=CANCELLED"| D3
    P4 -->|"Set is_booked=false"| D2
```

---

## 4. Complete REST API Documentation

Base URL: `http://localhost:8080`
Protected endpoints require header: `Authorization: Bearer <jwt_token>`

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register as `CUSTOMER` or `PROVIDER` (`ADMIN` blocked) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT token + role |
| `GET` | `/api/auth/me` | Authenticated | Return current user profile |

### Customers (`/api/customers`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/customers/profile` | `ROLE_CUSTOMER` | Get customer profile |
| `PUT` | `/api/customers/profile` | `ROLE_CUSTOMER` | Update name, phone, address |
| `GET` | `/api/customers/dashboard` | `ROLE_CUSTOMER` | Get live customer booking stats |

### Providers (`/api/providers`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/providers` | Public | List approved providers (`?search=&city=&serviceId=`) |
| `GET` | `/api/providers/{id}` | Public | Provider profile + offered services |
| `GET` | `/api/providers/{id}/availability` | Public | Open future slots (`?date=YYYY-MM-DD`) |
| `GET` | `/api/providers/me` | `ROLE_PROVIDER` | Logged-in provider profile |
| `GET` | `/api/providers/dashboard` | `ROLE_PROVIDER` | Live provider booking stats |
| `PUT` | `/api/providers/profile` | `ROLE_PROVIDER` | Update provider details & services |
| `POST` | `/api/providers/services` | `ROLE_PROVIDER` | Link service with optional custom fee/duration |
| `DELETE` | `/api/providers/services/{serviceId}` | `ROLE_PROVIDER` | Unlink service from provider |
| `GET` | `/api/providers/me/availability` | `ROLE_PROVIDER` | List all own upcoming slots (booked & open) |
| `POST` | `/api/providers/availability` | `ROLE_PROVIDER` | Add single slot or auto-split slot range |
| `DELETE` | `/api/providers/availability/{slotId}` | `ROLE_PROVIDER` | Delete an unbooked slot |

### Services (`/api/services`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/services` | Public | List services (`?search=&category=&includeInactive=`) |
| `GET` | `/api/services/{id}` | Public | Get single service |
| `POST` | `/api/services` | `ADMIN` / `PROVIDER` | Create service (auto-linked if provider) |
| `PUT` | `/api/services/{id}` | `ADMIN` / `PROVIDER` | Update service |
| `DELETE` | `/api/services/{id}` | `ADMIN` | Delete service |

### Appointments (`/api/appointments`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/appointments` | `ROLE_CUSTOMER` | Book slot with pessimistic lock |
| `GET` | `/api/appointments/my` | `ROLE_CUSTOMER` | Customer appointment history |
| `GET` | `/api/appointments/provider` | `ROLE_PROVIDER` | Provider appointment queue |
| `GET` | `/api/appointments/{id}` | Owner / Admin | View single appointment |
| `PUT` | `/api/appointments/{id}/status` | Role-scoped | Transition status + sync slot booking state |
| `DELETE` | `/api/appointments/{id}` | Owner / Admin | Cancel appointment & release slot |

### Admin (`/api/admin`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/admin/dashboard` | `ROLE_ADMIN` | Live totals, status breakdown, recent bookings |
| `GET` | `/api/admin/users` | `ROLE_ADMIN` | List all users (passwords excluded) |
| `PUT` | `/api/admin/users/{id}/role` | `ROLE_ADMIN` | Change user role |
| `PUT` | `/api/admin/users/{id}/status` | `ROLE_ADMIN` | Activate / deactivate user account |
| `GET` | `/api/admin/providers` | `ROLE_ADMIN` | List all providers (PENDING/APPROVED/DEACTIVATED) |
| `PUT` | `/api/admin/providers/{id}/status` | `ROLE_ADMIN` | Approve or deactivate provider |
| `GET` | `/api/admin/appointments` | `ROLE_ADMIN` | View all platform appointments |

### Contact (`/api/contact`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/contact` | Public | Submit validated contact inquiry |

---

## 5. Testing Documentation

Automated integration tests are located in:
`backend/src/test/java/com/appointment/AppointmentBookingIntegrationTest.java`

Run with: `mvn test`

| # | Test Scenario | Expected Outcome | Status |
|---|---|---|---|
| 1 | Customer registration & duplicate email check | `201 Created` first, `409 Conflict` on duplicate, password omitted | PASSED |
| 2 | Self-registration as ADMIN | Blocked with `400 Bad Request` | PASSED |
| 3 | Provider registration, Admin login & approval | Provider starts `PENDING`, transitions to `APPROVED` | PASSED |
| 4 | Service creation & availability creation | Past dates return `400`, batch 30-min split creates 2 slots | PASSED |
| 5 | Booking, double-booking prevention & slot release | First `201`, duplicate `409`, cancel frees slot, re-book `201` | PASSED |
| 6 | Approval, completion & RBAC enforcement | Customer gets `403` on confirm/admin, unauth gets `401`, provider completes | PASSED |

---

## 6. B.Tech Viva Questions & Answers

**Q1. Why did you choose JWT instead of HTTP sessions?**  
JWT is stateless, which decouples the React frontend from the Spring Boot backend. The server doesn't need to keep session memory; every request carries a signed token verified with HMAC-SHA256.

**Q2. How does your application prevent double booking when two users click Book at the exact same moment?**  
Inside `@Transactional`, `AvailabilityRepository.findByIdForUpdate()` uses `@Lock(LockModeType.PESSIMISTIC_WRITE)` which executes `SELECT ... FOR UPDATE` in MySQL. The second transaction waits until the first commits, sees `is_booked = true`, and receives `409 Conflict`.

**Q3. How are passwords secured?**  
Passwords are hashed with `BCryptPasswordEncoder` (salted adaptive hashing) before saving to MySQL. Plain-text passwords are never stored, logged, or returned in any DTO.

**Q4. Why is there a separate `provider_services` join table?**  
A provider can offer multiple services, and a service can be offered by multiple providers — a many-to-many relationship. Using `provider_services` keeps the schema normalized (3NF) and allows custom pricing/duration per provider.

**Q5. What happens to the time slot when an appointment is cancelled or rejected?**  
Within the same database transaction, the appointment status changes to `CANCELLED` or `REJECTED`, and `availability.is_booked` is reset to `false`, immediately returning the slot to the available pool.

**Q6. Why use DTOs instead of returning JPA Entities directly from controllers?**  
DTOs prevent exposing sensitive fields like `password`, avoid infinite JSON recursion from bidirectional relationships, decouple the API contract from the database schema, and let us apply Jakarta Bean Validation cleanly.

**Q7. How did you prevent privilege escalation during public registration?**  
`AuthService.register()` explicitly whitelists only `CUSTOMER` and `PROVIDER`. Any attempt to register with `role: "ADMIN"` returns `400 Bad Request`. Furthermore, every admin endpoint is protected in both `SecurityConfig` and `@PreAuthorize("hasRole('ADMIN')")`.

**Q8. How does Axios automatically attach the JWT token to requests?**  
In `src/services/api.js`, an Axios request interceptor reads the token from `sessionStorage` and adds `Authorization: Bearer <token>` to every outgoing API request.
