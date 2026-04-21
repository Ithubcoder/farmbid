package com.farmerbidding.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class AuctionDto {

    @Data
    @lombok.AllArgsConstructor
    @lombok.NoArgsConstructor
    @lombok.Builder
    public static class AuctionResponse {
        private Long id;
        private Long cropId;
        private String cropName;
        private String cropDescription;
        private BigDecimal basePrice;
        private String cropUnit;
        private BigDecimal cropQuantity;
        private String cropImageUrl;
        private String farmerName;
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private BigDecimal currentHighestBid;
        private String status;
        private Long winnerId;
        private String winnerName;
    }

    @Data
    @lombok.AllArgsConstructor
    @lombok.NoArgsConstructor
    public static class ScheduleAuctionRequest {
        private LocalDateTime startTime;
        private LocalDateTime endTime;
    }
}
