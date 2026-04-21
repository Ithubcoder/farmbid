package com.farmerbidding.repository;

import com.farmerbidding.entity.Bid;
import com.farmerbidding.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BidRepository extends JpaRepository<Bid, Long> {

    // Non-paginated (used internally)
    List<Bid> findByAuctionIdOrderByAmountDesc(Long auctionId);
    List<Bid> findByBidderOrderByBidTimeDesc(User bidder);
    Optional<Bid> findTopByAuctionIdOrderByAmountDesc(Long auctionId);

    // Paginated — public bid history
    Page<Bid> findByAuctionIdOrderByAmountDesc(Long auctionId, Pageable pageable);

    // Paginated — my bids
    Page<Bid> findByBidderOrderByBidTimeDesc(User bidder, Pageable pageable);

    // Count bids per auction (for stats)
    @Query("SELECT COUNT(b) FROM Bid b WHERE b.auction.id = :auctionId")
    long countByAuctionId(@Param("auctionId") Long auctionId);
}
