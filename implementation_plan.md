# Farmer Crop Bidding System — Implementation Plan

## Overview

A full-stack, role-based web application where **Farmers** list crops for auction, **Bidders** place real-time bids, and **Admins** approve and manage the entire process. Built with React (frontend), Spring Boot (backend), MySQL (database), and JWT authentication.

---

## User Review Required

> [!IMPORTANT]
> **MySQL credentials**: The plan assumes a local MySQL instance at `localhost:3306` with database `farmer_bidding_db`. Please confirm your MySQL root/user credentials so they can be wired into `application.properties`.

> [!IMPORTANT]
> **Real-time bidding strategy**: True WebSocket-based real-time bidding requires Spring WebSocket + STOMP on the backend and a `SockJS` client on the frontend. This adds complexity. **Alternative**: Polling every 5 seconds (simpler, no extra deps). The plan uses **WebSocket** by default — let me know if you prefer polling.

> [!WARNING]
> **Node.js / Java / Maven must be installed** on your machine. The plan assumes:
> - Java 17+, Maven 3.8+
> - Node.js 18+, npm 9+
> - MySQL 8.x running locally

---

## Tech Stack Summary

| Layer      | Technology                              |
|:-----------|:----------------------------------------|
| Frontend   | React 18, React Router v6, Axios, Context API |
| Backend    | Java 17, Spring Boot 3.x, Spring Security 6 |
| Database   | MySQL 8, Hibernate/JPA                  |
| Auth       | JWT (JJWT library)                      |
| Build      | Maven (backend), Vite (frontend)        |
| Server     | Apache Tomcat (embedded in Spring Boot) |

---

## Database Schema (Agent 1)

### Tables & Relationships

```
users
  - id (PK, BIGINT, AUTO_INCREMENT)
  - name (VARCHAR 100)
  - email (VARCHAR 150, UNIQUE)
  - password (VARCHAR 255, BCrypt-hashed)
  - role (ENUM: FARMER, BIDDER, ADMIN)
  - created_at (TIMESTAMP)

crops
  - id (PK, BIGINT, AUTO_INCREMENT)
  - farmer_id (FK → users.id)
  - name (VARCHAR 100)
  - description (TEXT)
  - quantity (DECIMAL)
  - unit (VARCHAR 20, e.g. kg, quintal)
  - base_price (DECIMAL 10,2)
  - image_url (VARCHAR 255)
  - status (ENUM: PENDING, APPROVED, REJECTED, SOLD)
  - created_at (TIMESTAMP)

auctions
  - id (PK, BIGINT, AUTO_INCREMENT)
  - crop_id (FK → crops.id, UNIQUE)
  - start_time (DATETIME)
  - end_time (DATETIME)
  - current_highest_bid (DECIMAL 10,2)
  - winner_id (FK → users.id, NULLABLE)
  - status (ENUM: SCHEDULED, ACTIVE, ENDED)

bids
  - id (PK, BIGINT, AUTO_INCREMENT)
  - auction_id (FK → auctions.id)
  - bidder_id (FK → users.id)
  - amount (DECIMAL 10,2)
  - bid_time (TIMESTAMP)
```

### Entity Relationships
```
User (1) ──< (N) Crop          [farmer owns crops]
Crop (1) ──  (1) Auction       [each crop has one auction]
Auction (1) ──< (N) Bid        [auction has many bids]
User (1) ──< (N) Bid           [bidder places many bids]
```

---

## REST API Endpoints (Agent 1)

### Auth (`/api/auth`)
| Method | Path | Description | Auth |
|:-------|:-----|:------------|:-----|
| POST | `/api/auth/register` | Register farmer or bidder | Public |
| POST | `/api/auth/login` | Login, returns JWT | Public |

### User (`/api/users`)
| Method | Path | Description | Auth |
|:-------|:-----|:------------|:-----|
| GET | `/api/users/me` | Get current user profile | Any user |

### Crops (`/api/crops`)
| Method | Path | Description | Auth |
|:-------|:-----|:------------|:-----|
| POST | `/api/crops` | Farmer lists a crop | FARMER |
| GET | `/api/crops/my` | Farmer views own crops | FARMER |
| GET | `/api/crops/marketplace` | All APPROVED crops | BIDDER, FARMER |
| GET | `/api/crops/{id}` | Get crop details | Any |
| PUT | `/api/crops/{id}` | Update crop (pre-approval) | FARMER |
| DELETE | `/api/crops/{id}` | Delete own crop | FARMER |

### Admin (`/api/admin`)
| Method | Path | Description | Auth |
|:-------|:-----|:------------|:-----|
| GET | `/api/admin/crops/pending` | View all PENDING crops | ADMIN |
| PUT | `/api/admin/crops/{id}/approve` | Approve + schedule auction | ADMIN |
| PUT | `/api/admin/crops/{id}/reject` | Reject a crop | ADMIN |
| GET | `/api/admin/auctions` | View all auctions | ADMIN |
| PUT | `/api/admin/auctions/{id}/end` | Finalize auction | ADMIN |
| GET | `/api/admin/users` | View all users | ADMIN |

### Bids (`/api/bids`)
| Method | Path | Description | Auth |
|:-------|:-----|:------------|:-----|
| POST | `/api/bids` | Place a bid on an auction | BIDDER |
| GET | `/api/bids/auction/{auctionId}` | Get all bids for an auction | Any |
| GET | `/api/bids/my` | Bidder's own bid history | BIDDER |

### Auctions (`/api/auctions`)
| Method | Path | Description | Auth |
|:-------|:-----|:------------|:-----|
| GET | `/api/auctions` | All active auctions | Any |
| GET | `/api/auctions/{id}` | Auction detail + highest bid | Any |

---

## Project Folder Structure

```
Farmer_Crop_Bidding_System/
├── backend/                          # Spring Boot Maven project
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/farmerbidding/
│       │   ├── config/               # SecurityConfig, JwtConfig, CorsConfig
│       │   ├── controller/           # AuthController, CropController, BidController,
│       │   │                         # AuctionController, AdminController
│       │   ├── dto/                  # Request/Response DTOs
│       │   ├── entity/               # User, Crop, Auction, Bid (JPA entities)
│       │   ├── exception/            # GlobalExceptionHandler, custom exceptions
│       │   ├── repository/           # JPA Repositories
│       │   ├── security/             # JwtUtil, JwtFilter, UserDetailsServiceImpl
│       │   ├── service/              # AuthService, CropService, BidService,
│       │   │                         # AuctionService, AdminService
│       │   └── FarmerBiddingApplication.java
│       └── resources/
│           └── application.properties
│
└── frontend/                         # React + Vite project
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/                      # axios instance + API calls
        ├── components/               # Reusable UI components (Navbar, CropCard, BidForm…)
        ├── context/                  # AuthContext (JWT storage + user state)
        ├── pages/
        │   ├── Home.jsx
        │   ├── Login.jsx
        │   ├── Register.jsx
        │   ├── farmer/               # FarmerDashboard, ListCrop, MyCrops
        │   ├── bidder/               # BidderDashboard, Marketplace, AuctionDetail, BidHistory
        │   └── admin/                # AdminDashboard, PendingCrops, ManageAuctions, Users
        ├── routes/                   # ProtectedRoute (role-based guards)
        ├── App.jsx
        └── main.jsx
```

---

## Authentication Flow

```
1. User POSTs to /api/auth/register  → password BCrypt-hashed, saved to DB
2. User POSTs to /api/auth/login     → returns JWT (24h expiry) + user role
3. Frontend stores JWT in localStorage
4. Every subsequent request includes: Authorization: Bearer <token>
5. JwtFilter validates token → injects UserDetails into SecurityContext
6. Method-level @PreAuthorize("hasRole('FARMER')") guards each endpoint
```

---

## Proposed Changes

### Agent 1 — Architecture (Reference Documents)
Already captured in this plan. Will be embedded as comments/README files in the project.

---

### Agent 2 — Backend (Spring Boot)

#### [NEW] `backend/pom.xml`
Spring Boot 3.x, Spring Security, Spring Data JPA, MySQL Connector, JJWT, Lombok, Spring Web, Spring Validation.

#### [NEW] `backend/src/main/resources/application.properties`
Database URL, Hibernate DDL auto (`update`), JWT secret, server port `8080`.

#### [NEW] JPA Entities
- `entity/User.java`
- `entity/Crop.java`
- `entity/Auction.java`
- `entity/Bid.java`

#### [NEW] Repositories
- `repository/UserRepository.java`
- `repository/CropRepository.java`
- `repository/AuctionRepository.java`
- `repository/BidRepository.java`

#### [NEW] Security Layer
- `security/JwtUtil.java` — token generation + validation
- `security/JwtAuthFilter.java` — OncePerRequestFilter
- `security/UserDetailsServiceImpl.java`
- `config/SecurityConfig.java` — permit auth endpoints, secure rest

#### [NEW] Services + Controllers
All 5 service classes and 5 controllers (Auth, Crop, Bid, Auction, Admin) with full business logic.

#### [NEW] DTOs + Exception Handling
Request/Response DTOs for all endpoints. `GlobalExceptionHandler` for clean error responses.

---

### Agent 3 — Frontend (React)

#### [NEW] `frontend/` (Vite React app)
#### [NEW] `src/context/AuthContext.jsx` — JWT decode, login/logout, role
#### [NEW] `src/api/axiosInstance.js` — base URL + auth header interceptor
#### [NEW] `src/api/*.js` — auth, crop, bid, auction, admin API modules
#### [NEW] `src/routes/ProtectedRoute.jsx` — role-based route guards
#### [NEW] All 10+ pages across Farmer / Bidder / Admin roles
#### [NEW] `src/index.css` — premium dark-themed design system

---

### Agent 4 — Integration & Config

#### [NEW] `README.md` — complete setup instructions
#### [NEW] CORS config in Spring Boot to allow `http://localhost:5173`
#### [NEW] Vite proxy config (`/api` → `http://localhost:8080`)
#### [NEW] MySQL schema init instructions
#### [NEW] End-to-end workflow verification

---

## Verification Plan

### Automated API Tests (Postman)
1. `POST /api/auth/register` → 201
2. `POST /api/auth/login` → 200 + JWT
3. `POST /api/crops` (FARMER token) → 201
4. `PUT /api/admin/crops/{id}/approve` (ADMIN token) → 200
5. `POST /api/bids` (BIDDER token) → 201
6. `GET /api/auctions/{id}` → correct highest bid

### Manual UI Verification
- Farmer registers/logs in → lists crop → sees pending status
- Admin logs in → approves crop → auction created
- Bidder logs in → sees marketplace → places bid → bid history updates
- Admin finalizes auction → farmer sees "SOLD" status

### Build Verification
- `mvn clean install` succeeds without errors
- `npm run build` succeeds without errors
- App runs on `http://localhost:5173` (frontend) + `http://localhost:8080` (backend)
