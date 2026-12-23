# BookEase — Appointment Booking Management System

A complete, full-stack **Appointment Booking Management System** built as a B.Tech Java Full Stack project using **React.js**, **Java Spring Boot**, **Spring Security + JWT**, and **MySQL 8.0**.

---

## Key Features

### Customer
- Register and log in securely with BCrypt + JWT authentication.
- Browse active services and search/filter approved providers by keyword, city, and service.
- View detailed provider profiles, offered services, fees, and live open slots.
- Book appointments via an interactive calendar and slot picker with instant booking reference confirmation.
- View upcoming appointments, booking history, and cancel eligible bookings (releasing the slot immediately).
- Update personal profile and track real dashboard statistics.

### Service Provider
- Register as a provider (profile enters `PENDING` state until approved by an admin).
- Create new catalog services or link existing services with custom price/duration.
- Publish single or auto-split batch availability slots for upcoming dates (past dates blocked).
- Accept (`CONFIRMED`), Reject (`REJECTED`), Complete (`COMPLETED`), or Cancel (`CANCELLED`) appointments.
- View customer details relevant to bookings and track live appointment statistics.

### Administrator
- Secure admin dashboard with real MySQL database statistics and status breakdown bars.
- Approve, deactivate, or review service providers.
- Manage users, activate/deactivate accounts, and update user roles.
- Full CRUD management over the service catalog.
- View and cancel appointments platform-wide.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, HTML5, CSS3, JavaScript (ES6+), React Router v7, Axios, Lucide React |
| **Backend** | Java 21+, Spring Boot 3.5.0, Spring Web, Spring Data JPA, Hibernate 6, Spring Security 6, JJWT 0.12.6, Bean Validation |
| **Database** | MySQL 8.0+ (`appointment_booking_db`) |
| **Build & Test** | Maven, npm, JUnit 5, Spring MockMvc |

---

## Project Folder Structure

```text
appointment-booking/
├── frontend/
│   ├── src/
│   │   ├── components/     # Navbar, Footer, Sidebar, DashboardCard, AppointmentTable, BookingForm,
│   │   │                   # ProviderCard, ServiceCard, CalendarPicker, ConfirmDialog, StatusBadge, etc.
│   │   ├── pages/          # All 16 responsive pages (Home, About, Services, Providers, Dashboards, etc.)
│   │   ├── services/       # Axios client with JWT interceptor & formatters
│   │   ├── context/        # AuthContext (session, login, register, logout)
│   │   ├── hooks/          # Custom hooks (usePageTitle, useDebounce)
│   │   ├── routes/         # ProtectedRoute role guard
│   │   ├── styles/         # White & blue design system (index.css)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── src/main/java/com/appointment/
│   │   ├── controller/     # REST API controllers (Auth, Customer, Provider, Service, Appointment, Admin, Contact)
│   │   ├── service/        # Business logic & transactional booking engine
│   │   ├── repository/     # Spring Data JPA repositories (with pessimistic write locking)
│   │   ├── entity/         # 7 normalized JPA entities + domain enums
│   │   ├── dto/            # Request/response DTOs (never exposing passwords)
│   │   ├── config/         # SecurityConfig, CORS, DataInitializer
│   │   ├── security/       # JwtService, JwtAuthenticationFilter, CustomUserDetailsService
│   │   └── exception/      # GlobalExceptionHandler & custom exceptions
│   ├── src/main/resources/
│   │   └── application.properties
│   ├── src/test/java/com/appointment/
│   │   └── AppointmentBookingIntegrationTest.java
│   └── pom.xml
│
├── database/
│   ├── schema.sql          # Complete MySQL DDL (7 tables, FKs, constraints, indexes)
│   └── sample_data.sql     # Reference SQL seed data
│
├── docs/
│   └── PROJECT_DOCUMENTATION.md   # Architecture, ER Diagram, DFD, API Docs, Testing & Viva Q&A
│
└── README.md
```

---

## Demo Login Credentials

When the backend starts against an empty `appointment_booking_db`, `DataInitializer` automatically seeds these accounts with **real runtime-encoded BCrypt hashes** and dynamic future availability slots:

| Role | Email | Password |
|---|---|---|
| **Administrator** | `admin@bookease.com` | `Admin@123` |
| **Provider** (Approved) | `dr.arjun@bookease.com` | `Provider@123` |
| **Provider** (Approved) | `dr.priya@bookease.com` | `Provider@123` |
| **Provider** (Approved) | `rahul.tech@bookease.com` | `Provider@123` |
| **Provider** (Approved) | `meera.law@bookease.com` | `Provider@123` |
| **Provider** (Pending Approval) | `vikram.patel@bookease.com` | `Provider@123` |
| **Customer** | `ananya@bookease.com` | `Customer@123` |
| **Customer** | `karthik@bookease.com` | `Customer@123` |

---

## Setup & How to Run

### 1. Database Setup (MySQL)
1. Start your **MySQL 8.0 Server** service.
2. Open **MySQL Workbench** (or CLI) and run:
   ```sql
   source database/schema.sql;
   ```
   *(You can let Spring Boot's `DataInitializer` seed demo data automatically on first startup so all BCrypt hashes and future slot dates are freshly generated. Alternatively, `database/sample_data.sql` is provided for reference.)*

### 2. Backend Setup (Spring Boot)
Configure environment variables if your MySQL password is not empty:

```powershell
# Windows PowerShell
$env:DB_URL="jdbc:mysql://localhost:3306/appointment_booking_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
$env:JWT_SECRET="your_base64_256bit_secret_key"
```

Start the Spring Boot server:
```powershell
cd appointment-booking/backend
mvn spring-boot:run
```
Backend runs at: `http://localhost:8080`

Run automated integration tests:
```powershell
mvn test
```

### 3. Frontend Setup (React + Vite)
In a new terminal:
```powershell
cd appointment-booking/frontend
npm install
npm run dev
```
Frontend runs at: `http://localhost:5173`

---

## Double-Booking Prevention & Persistence

- Every booking executes inside a `@Transactional` boundary.
- The selected `Availability` row is locked using **`LockModeType.PESSIMISTIC_WRITE`** (`SELECT ... FOR UPDATE`).
- The backend verifies:
  1. Provider is `APPROVED` and active.
  2. Service is active and offered by the selected provider.
  3. Date is today/future and time has not passed.
  4. Slot is **not booked** and no active appointment (`PENDING`, `CONFIRMED`, `COMPLETED`) exists at that provider/date/start time.
- If valid, `availability.is_booked` is set to `true` and the appointment is committed to MySQL.
- When cancelled or rejected, the slot is locked and `is_booked` is reset to `false`, immediately releasing it for future bookings.
- All data persists across server restarts in MySQL (`spring.jpa.hibernate.ddl-auto=update`).

---

## Step-by-Step College Evaluation Demo Flow

1. Open `http://localhost:5173` and show the Home, Services, and Providers pages (live API data).
2. Log in as **Customer** (`ananya@bookease.com` / `Customer@123`).
3. Navigate to **Book Appointment** → choose a Service → Provider → Date → Slot → Confirm. Note the booking reference ID.
4. Go back to the same provider's slots to show that the booked slot disappeared.
5. Open **My Appointments** to show the new `PENDING` booking.
6. Log in as **Provider** (`dr.arjun@bookease.com` / `Provider@123`) → publish a new slot batch → click **Accept** on the booking → click **Complete**.
7. Log in as **Admin** (`admin@bookease.com` / `Admin@123`) → show live statistics → approve pending provider **Dr. Vikram Patel** → show he now appears publicly on `/providers`.
8. Demonstrate **Cancellation & Slot Release**: cancel a pending booking as Customer, then show the slot reappears as open.
9. Restart the Spring Boot backend and refresh the browser to prove full MySQL persistence.

See [PROJECT_DOCUMENTATION.md](./docs/PROJECT_DOCUMENTATION.md) for ER Diagrams, DFDs, API Reference, Testing Report, and Viva Q&A.
