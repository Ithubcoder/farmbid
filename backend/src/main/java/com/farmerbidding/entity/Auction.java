package com.farmerbidding.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "auctions", indexes = {
    @Index(name = "idx_auction_status", columnList = "status"),
    @Index(name = "idx_auction_crop",   columnList = "crop_id")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Auction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Version
    private Long version;  // optimistic locking — prevents concurrent bid overwrites

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "crop_id", unique = true, nullable = false)
    private Crop crop;

    @Column(name = "start_time")
    private LocalDateTime startTime;

    @Column(name = "end_time")
    private LocalDateTime endTime;

    @Column(name = "current_highest_bid", precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal currentHighestBid = BigDecimal.ZERO;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "winner_id")
    private User winner;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Status status = Status.SCHEDULED;

    public enum Status {
        SCHEDULED, ACTIVE, ENDED
    }
}
