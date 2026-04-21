# Improvement Plan — Farmer Crop Bidding System

## What already exists (no re-implementation needed)
- ✅ WebSocket STOMP config (`WebSocketConfig.java`)
- ✅ `SimpMessagingTemplate` in `BidService` broadcasting to `/topic/auction/{id}`
- ✅ `@Transactional` on `placeBid`
- ✅ Global exception handler, DTOs, layered architecture
- ✅ Frontend dynamic `import('sockjs-client')` (fixed in previous session)

---

## Problems to Fix / Features to Add

| # | Problem | Fix |
|---|---------|-----|
| 1 | **Race condition** on concurrent bids — two bidders can win at same amount | Pessimistic write lock on `Auction` row in `placeBid` |
| 2 | **No caching** — every marketplace/auction GET hits DB | Caffeine in-memory cache (no Redis needed) |
| 3 | **No DB indexes** — `bids` table has no index on `auction_id`, `amount` | Add `@Index` annotations on entities |
| 4 | **No pagination** — marketplace returns ALL auctions/bids | Add `Pageable` to auction + bid endpoints |
| 5 | **WebSocket no heartbeat** — clients drop silently | Add heartbeat + `/topic/auction-ended` channel |
| 6 | **Frontend no pagination** — marketplace loads all | Add page/load-more in Marketplace.jsx |
| 7 | **No load balancing docs** | Nginx config for 2 backend instances |

---

## Proposed Changes

### Backend — Concurrency Fix

#### [MODIFY] BidRepository.java
Add JPQL pessimistic lock query to fetch auction for update.

#### [MODIFY] BidService.java
- Replace `findById` with `findByIdWithLock` to get `PESSIMISTIC_WRITE` lock
- This ensures only one transaction wins for the same bid slot

---

### Backend — Caching (Caffeine)

#### [MODIFY] pom.xml
Add `spring-boot-starter-cache` + `caffeine` dependency.

#### [NEW] CacheConfig.java
Configure Caffeine caches:
- `auctions` — TTL 30s, max 200 entries (evicted on approve/end)
- `marketplace` — TTL 60s, max 1 entry (evicted on new bid)

#### [MODIFY] AuctionService.java
Add `@Cacheable("auctions")` on `getAuctionById`, `@CacheEvict` on writes.

#### [MODIFY] AdminService.java
Add `@CacheEvict` on `approveCrop`, `endAuction`.

---

### Backend — Database Indexes

#### [MODIFY] Bid.java
Add `@Table(indexes = {...})` for `(auction_id, amount DESC)` and `(bidder_id)`.

#### [MODIFY] Auction.java
Add index on `status`.

---

### Backend — Pagination

#### [MODIFY] AuctionRepository.java
Add `Page<Auction> findByStatus(Auction.Status status, Pageable pageable)`.

#### [MODIFY] BidRepository.java
Add `Page<Bid> findByAuctionIdOrderByAmountDesc(Long id, Pageable pageable)`.

#### [MODIFY] AuctionController.java
Add `?page=0&size=10` query params to `GET /api/auctions`.

#### [MODIFY] BidController.java
Add `?page=0&size=20` to `GET /api/bids/auction/{id}`.

---

### Backend — WebSocket Hardening

#### [MODIFY] WebSocketConfig.java
Add heartbeat intervals and enable `/topic/auction-ended` broadcast from `AdminService`.

#### [MODIFY] AdminService.java
After `endAuction`, broadcast to `/topic/auction-ended/{id}` so all live bidders get notified instantly.

---

### Frontend — Auction-Ended WebSocket channel

#### [MODIFY] AuctionDetail.jsx
Subscribe to `/topic/auction-ended/{id}` → show "Auction Ended" banner, disable bid form.

---

### Frontend — Marketplace Pagination

#### [MODIFY] Marketplace.jsx
Add `page` state, "Load More" button, call `GET /api/auctions?page=N&size=9`.

---

### Load Balancing

#### [NEW] nginx.conf
Upstream block with 2 backend instances on ports 8080/8081, sticky sessions via IP hash.

---

## Verification Plan
1. Run `mvn clean install` — must succeed
2. Test concurrent bids: two simultaneous `POST /api/bids` with same amount → only one succeeds
3. Confirm `GET /api/auctions?page=0&size=5` returns paginated response
4. Open two browser tabs on auction detail → place bid in tab 1 → bid appears instantly in tab 2
5. Admin ends auction → both tabs instantly show "ENDED" banner

## Open Questions
> [!IMPORTANT]
> **Redis vs Caffeine**: This plan uses Caffeine (in-process cache, no extra infrastructure). If you plan to run multiple backend instances simultaneously, Caffeine caches won't stay in sync — you'd need Redis then. Should I use Redis instead?

> [!NOTE]
> **Pagination page size**: Defaulting to `size=9` for marketplace (3-column grid) and `size=20` for bid history. Adjust as needed.
