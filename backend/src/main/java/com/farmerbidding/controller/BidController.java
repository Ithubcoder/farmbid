package com.farmerbidding.controller;

import com.farmerbidding.dto.BidDto;
import com.farmerbidding.service.BidService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bids")
@RequiredArgsConstructor
public class BidController {

    private final BidService bidService;

    /** POST /api/bids — place a bid (BIDDER only) */
    @PostMapping
    @PreAuthorize("hasRole('BIDDER')")
    public ResponseEntity<BidDto.BidResponse> placeBid(@Valid @RequestBody BidDto.PlaceBidRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bidService.placeBid(request));
    }

    /**
     * GET /api/bids/auction/{auctionId}?page=0&size=20
     * Paginated bid history for an auction — sorted by amount DESC.
     */
    @GetMapping("/auction/{auctionId}")
    public ResponseEntity<Page<BidDto.BidResponse>> getBidsForAuction(
            @PathVariable Long auctionId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(bidService.getBidsForAuctionPaged(auctionId, page, size));
    }

    /** GET /api/bids/auction/{auctionId}/all — non-paginated (for AuctionDetail initial load) */
    @GetMapping("/auction/{auctionId}/all")
    public ResponseEntity<List<BidDto.BidResponse>> getAllBidsForAuction(@PathVariable Long auctionId) {
        return ResponseEntity.ok(bidService.getBidsForAuction(auctionId));
    }

    /** GET /api/bids/my?page=0&size=10 — bidder's own bid history */
    @GetMapping("/my")
    @PreAuthorize("hasRole('BIDDER')")
    public ResponseEntity<Page<BidDto.BidResponse>> getMyBids(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(bidService.getMyBidsPaged(page, size));
    }
}
