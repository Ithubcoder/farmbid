package com.farmerbidding.repository;

import com.farmerbidding.entity.Auction;
import com.farmerbidding.entity.Crop;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;

@Repository
public interface AuctionRepository extends JpaRepository<Auction, Long> {

    Optional<Auction> findByCrop(Crop crop);
    Optional<Auction> findByCropId(Long cropId);

    // Full list (non-paginated, used by admin)
    List<Auction> findByStatus(Auction.Status status);

    // Paginated — for marketplace / public API
    Page<Auction> findByStatus(Auction.Status status, Pageable pageable);

    // Paginated — all auctions (admin)
    Page<Auction> findAllByOrderByIdDesc(Pageable pageable);

    // Pessimistic write lock — used in placeBid to prevent concurrent bids on same auction
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM Auction a WHERE a.id = :id")
    Optional<Auction> findByIdWithLock(@Param("id") Long id);
}
