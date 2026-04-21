package com.farmerbidding.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;

public class CropDto {

    @Data
    public static class CreateRequest {
        @NotBlank(message = "Crop name is required")
        private String name;

        private String description;

        @NotNull(message = "Quantity is required")
        @Positive(message = "Quantity must be positive")
        private BigDecimal quantity;

        @NotBlank(message = "Unit is required")
        private String unit;

        @NotNull(message = "Base price is required")
        @Positive(message = "Base price must be positive")
        private BigDecimal basePrice;

        private String imageUrl;
    }

    @Data
    @lombok.AllArgsConstructor
    @lombok.NoArgsConstructor
    @lombok.Builder
    public static class CropResponse {
        private Long id;
        private String name;
        private String description;
        private BigDecimal quantity;
        private String unit;
        private BigDecimal basePrice;
        private String imageUrl;
        private String status;
        private Long farmerId;
        private String farmerName;
        private String createdAt;
    }
}
