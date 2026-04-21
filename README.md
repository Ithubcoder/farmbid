# FarmBid — Farmer Crop Bidding System

A full-stack, real-time crop auction platform built with:
- **Backend**: Spring Boot 3 + Spring Security + JWT + WebSocket (STOMP/SockJS)
- **Frontend**: React 18 + Vite + Axios
- **Database**: MySQL 8 + Hibernate/JPA
- **Real-Time**: WebSocket with STOMP protocol

---

## 🚀 Quick Start

### Prerequisites
- Java 17+ (check: `java -version`)
- Maven 3.8+ (check: `mvn -version`)
- Node.js 18+ (check: `node -version`)
- MySQL 8 running on port 3306

### Step 1: Set Up Database
Your MySQL instance needs the database created (you said it's already done):
```sql
CREATE DATABASE IF NOT EXISTS farmer_bidding_db;
```

### Step 2: Create Admin User (First Time Only)
After the backend starts for the first time (tables are auto-created by Hibernate), run this SQL:
```sql
USE farmer_bidding_db;

INSERT INTO users (name, email, password, role, created_at)
VALUES (
  'Admin',
  'admin@farmbid.com',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lHHG',
  'ADMIN',
  NOW()
);
```
> **Admin credentials**: Email: `admin@farmbid.com`, Password: `admin123`

### Step 3: Start the Backend
```powershell
cd Farmer_Crop_Bidding_System\backend
mvn spring-boot:run
```
Backend runs at: **http://localhost:8080**

### Step 4: Install Frontend Dependencies
```powershell
cd Farmer_Crop_Bidding_System\frontend
npm install
```

### Step 5: Start the Frontend
```powershell
npm run dev
```
Frontend runs at: **http://localhost:5173**

---

## 🔑 Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@farmbid.com | admin123 |
| Register your own Farmer/Bidder accounts via the UI |

---

## 📱 Application URLs

| Page | URL |
|------|-----|
| Home | http://localhost:5173/ |
| Login | http://localhost:5173/login |
| Register | http://localhost:5173/register |
| Marketplace | http://localhost:5173/marketplace |
| Farmer Dashboard | http://localhost:5173/farmer |
| Bidder Dashboard | http://localhost:5173/bidder |
| Admin Dashboard | http://localhost:5173/admin |

---

## 🔄 Workflow

1. **Farmer** registers → logs in → lists crop (status: PENDING)
2. **Admin** logs in → reviews pending crops → approves (creates ACTIVE auction)
3. **Bidder** registers → logs in → goes to Marketplace → clicks "Bid Now"
4. **Live bidding**: Bids update in real-time via WebSocket for ALL connected users
5. **Admin** ends auction when done → crop marked SOLD, winner assigned
6. **Farmer** sees SOLD status in dashboard

---

## 📡 API Endpoints

### Auth
- `POST /api/auth/register` — Register user
- `POST /api/auth/login` — Login (returns JWT)

### Crops
- `POST /api/crops` — List crop (FARMER)
- `GET /api/crops/my` — My crops (FARMER)
- `GET /api/crops/marketplace` — All approved crops

### Auctions
- `GET /api/auctions` — Active auctions
- `GET /api/auctions/{id}` — Auction detail

### Bids
- `POST /api/bids` — Place bid (BIDDER)
- `GET /api/bids/auction/{id}` — Auction bids
- `GET /api/bids/my` — My bids (BIDDER)

### Admin
- `GET /api/admin/crops/pending` — Pending crops
- `PUT /api/admin/crops/{id}/approve` — Approve crop
- `PUT /api/admin/crops/{id}/reject` — Reject crop
- `PUT /api/admin/auctions/{id}/end` — End auction

---

## ⚡ Real-Time WebSocket

- **Endpoint**: `ws://localhost:8080/ws` (SockJS)
- **Subscribe**: `/topic/auction/{auctionId}`
- **Message Format**:
```json
{
  "auctionId": 1,
  "highestBid": 5000.00,
  "bidderName": "John Doe",
  "bidTime": "2024-01-01T12:00:00",
  "bidId": 42
}
```

---

## 🗂️ Project Structure

```
Farmer_Crop_Bidding_System/
├── backend/                     # Spring Boot
│   ├── pom.xml
│   └── src/main/java/com/farmerbidding/
│       ├── config/              # Security + WebSocket config
│       ├── controller/          # REST controllers
│       ├── dto/                 # Request/Response DTOs
│       ├── entity/              # JPA entities
│       ├── exception/           # Global exception handler
│       ├── repository/          # JPA repositories
│       ├── security/            # JWT filter + UserDetailsService
│       └── service/             # Business logic
│
└── frontend/                    # React + Vite
    └── src/
        ├── api/                 # Axios modules per feature
        ├── components/          # Navbar, CropCard
        ├── context/             # AuthContext (JWT state)
        ├── pages/
        │   ├── farmer/          # Dashboard, ListCrop
        │   ├── bidder/          # Dashboard, Marketplace, AuctionDetail
        │   └── admin/           # AdminDashboard
        └── routes/              # ProtectedRoute
```
