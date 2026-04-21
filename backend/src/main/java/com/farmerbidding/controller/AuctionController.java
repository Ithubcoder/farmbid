package com.farmerbidding.controller;

import com.farmerbidding.dto.AuctionDto;
import com.farmerbidding.service.AuctionService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/auctions")
@RequiredArgsConstructor
public class AuctionController {

    private final AuctionService auctionService;

    /**
     * GET /api/auctions?page=0&size=9
     * Returns paginated active auctions for the Marketplace.
     * Default: page 0, size 9 (3-column grid).
     */
    @GetMapping
    public ResponseEntity<Page<AuctionDto.AuctionResponse>> getAllActiveAuctions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "9") int size) {
        return ResponseEntity.ok(auctionService.getAllActiveAuctionsPaged(page, size));
    }

    /** GET /api/auctions/all — all auctions non-paginated (admin internal use) */
    @GetMapping("/all")
    public ResponseEntity<List<AuctionDto.AuctionResponse>> getAllAuctions() {
        return ResponseEntity.ok(auctionService.getAllAuctions());
    }

    /** GET /api/auctions/{id} — single auction with current highest bid */
    @GetMapping("/{id}")
    public ResponseEntity<AuctionDto.AuctionResponse> getAuctionById(@PathVariable Long id) {
        return ResponseEntity.ok(auctionService.getAuctionById(id));
    }
}
