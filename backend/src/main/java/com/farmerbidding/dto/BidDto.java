package com.farmerbidding.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

public class BidDto {

    @Data
    public static class PlaceBidRequest {
        @NotNull(message = "Auction ID is required")
        private Long auctionId;

        @NotNull(message = "Bid amount is required")
        @Positive(message = "Bid amount must be positive")
        private BigDecimal amount;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @Builder
    public static class BidResponse {
        private Long id;
        private Long auctionId;
        private Long bidderId;
        private String bidderName;
        private BigDecimal amount;
        private String bidTime;
        private Long totalBids;        // total bids on this auction (for real-time counter)
    }

    /**
     * WebSocket message broadcast to /topic/auction/{id} on every new bid.
     * Frontend uses this to update bid list + highest bid in real-time.
     */
    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @Builder
    public static class BidUpdateMessage {
        private Long auctionId;
        private BigDecimal highestBid;
        private String bidderName;
        private String bidTime;
        private Long bidId;
        private Long totalBids;       // live bid count
    }

    /**
     * WebSocket message broadcast to /topic/auction-ended/{id} when admin ends auction.
     * Frontend shows "AUCTION ENDED" banner and disables bid form instantly.
     */
    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @Builder
    public static class AuctionEndedMessage {
        private Long auctionId;
        private String winnerName;
        private BigDecimal finalBid;
        private String endedAt;
    }
}
