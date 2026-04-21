package com.farmerbidding.service;

import com.farmerbidding.dto.BidDto;
import com.farmerbidding.entity.Auction;
import com.farmerbidding.entity.Bid;
import com.farmerbidding.entity.User;
import com.farmerbidding.exception.BadRequestException;
import com.farmerbidding.exception.ResourceNotFoundException;
import com.farmerbidding.repository.AuctionRepository;
import com.farmerbidding.repository.BidRepository;
import com.farmerbidding.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Caching;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class BidService {

    private final BidRepository bidRepository;
    private final AuctionRepository auctionRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Places a bid with PESSIMISTIC_WRITE row-level lock on the Auction.
     * Only one transaction can hold the lock at a time — prevents duplicate winners.
     *
     * Evicts 3 caches so stale data never hides a new bid.
     * Broadcasts to /topic/auction/{id} so ALL connected browser tabs update instantly.
     */
    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "auctions",    key = "#request.auctionId"),
        @CacheEvict(value = "marketplace", allEntries = true),
        @CacheEvict(value = "bidHistory",  key = "#request.auctionId")
    })
    public BidDto.BidResponse placeBid(BidDto.PlaceBidRequest request) {
        User bidder = getCurrentUser();

        // Acquire PESSIMISTIC_WRITE lock — blocks other transactions on this auction row
        Auction auction = auctionRepository.findByIdWithLock(request.getAuctionId())
                .orElseThrow(() -> new ResourceNotFoundException("Auction not found: " + request.getAuctionId()));

        // ── Validations ──────────────────────────────────────────────────────────
        if (auction.getStatus() != Auction.Status.ACTIVE) {
            throw new BadRequestException("This auction is not active (status: " + auction.getStatus() + ")");
        }
        if (auction.getEndTime() != null && LocalDateTime.now().isAfter(auction.getEndTime())) {
            // Auto-mark as ENDED if time expired
            auction.setStatus(Auction.Status.ENDED);
            auctionRepository.save(auction);
            throw new BadRequestException("Auction time has expired. It has been marked as ended.");
        }

        BigDecimal currentHighest = auction.getCurrentHighestBid();
        BigDecimal basePrice      = auction.getCrop().getBasePrice();
        BigDecimal minimumBid     = (currentHighest == null || currentHighest.compareTo(BigDecimal.ZERO) == 0)
                                    ? basePrice : currentHighest;

        if (request.getAmount().compareTo(minimumBid) <= 0) {
            throw new BadRequestException("Your bid must be higher than ₹" + minimumBid
                    + ". Enter ₹" + minimumBid.add(BigDecimal.ONE) + " or more.");
        }
        // ────────────────────────────────────────────────────────────────────────

        // Save bid record
        Bid bid = Bid.builder()
                .auction(auction)
                .bidder(bidder)
                .amount(request.getAmount())
                .build();
        bidRepository.save(bid);

        // Update auction's highest bid and current winner
        auction.setCurrentHighestBid(request.getAmount());
        auction.setWinner(bidder);
        auctionRepository.save(auction);

        long totalBids = bidRepository.countByAuctionId(auction.getId());

        // ── Real-time WebSocket broadcast ────────────────────────────────────────
        // Every browser tab open on /bidder/auction/{id} receives this message
        // and updates its UI (bid list + highest bid panel) instantly — no refresh.
        BidDto.BidUpdateMessage wsMsg = BidDto.BidUpdateMessage.builder()
                .auctionId(auction.getId())
                .highestBid(request.getAmount())
                .bidderName(bidder.getName())
                .bidTime(bid.getBidTime() != null ? bid.getBidTime().toString() : LocalDateTime.now().toString())
                .bidId(bid.getId())
                .totalBids(totalBids)
                .build();

        messagingTemplate.convertAndSend("/topic/auction/" + auction.getId(), wsMsg);
        log.info("Bid placed on auction {}: ₹{} by {} | totalBids={}",
                auction.getId(), request.getAmount(), bidder.getName(), totalBids);
        // ────────────────────────────────────────────────────────────────────────

        return BidDto.BidResponse.builder()
                .id(bid.getId())
                .auctionId(auction.getId())
                .bidderId(bidder.getId())
                .bidderName(bidder.getName())
                .amount(bid.getAmount())
                .bidTime(bid.getBidTime() != null ? bid.getBidTime().toString() : LocalDateTime.now().toString())
                .totalBids(totalBids)
                .build();
    }

    @Transactional(readOnly = true)
    public List<BidDto.BidResponse> getBidsForAuction(Long auctionId) {
        return bidRepository.findByAuctionIdOrderByAmountDesc(auctionId)
                .stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Page<BidDto.BidResponse> getBidsForAuctionPaged(Long auctionId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        return bidRepository.findByAuctionIdOrderByAmountDesc(auctionId, pageable)
                .map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public List<BidDto.BidResponse> getMyBids() {
        User bidder = getCurrentUser();
        return bidRepository.findByBidderOrderByBidTimeDesc(bidder)
                .stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Page<BidDto.BidResponse> getMyBidsPaged(int page, int size) {
        User bidder = getCurrentUser();
        Pageable pageable = PageRequest.of(page, size);
        return bidRepository.findByBidderOrderByBidTimeDesc(bidder, pageable)
                .map(this::mapToResponse);
    }

    private BidDto.BidResponse mapToResponse(Bid bid) {
        return BidDto.BidResponse.builder()
                .id(bid.getId())
                .auctionId(bid.getAuction().getId())
                .bidderId(bid.getBidder().getId())
                .bidderName(bid.getBidder().getName())
                .amount(bid.getAmount())
                .bidTime(bid.getBidTime() != null ? bid.getBidTime().toString() : null)
                .build();
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + email));
    }
}
