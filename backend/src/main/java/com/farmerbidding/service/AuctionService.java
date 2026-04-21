package com.farmerbidding.service;

import com.farmerbidding.dto.AuctionDto;
import com.farmerbidding.entity.Auction;
import com.farmerbidding.exception.ResourceNotFoundException;
import com.farmerbidding.repository.AuctionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AuctionService {

    private final AuctionRepository auctionRepository;

    /**
     * Paginated active auctions for Marketplace.
     * Cached 60s — evicted on crop approve or bid.
     */
    @Cacheable(value = "marketplace", key = "#page + '-' + #size")
    @Transactional(readOnly = true)
    public Page<AuctionDto.AuctionResponse> getAllActiveAuctionsPaged(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return auctionRepository.findByStatus(Auction.Status.ACTIVE, pageable)
                .map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public List<AuctionDto.AuctionResponse> getAllActiveAuctions() {
        return auctionRepository.findByStatus(Auction.Status.ACTIVE)
                .stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AuctionDto.AuctionResponse> getAllAuctions() {
        return auctionRepository.findAll()
                .stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    /**
     * Single auction by ID — cached 30s.
     * NOTE: Do NOT call from inside another @Transactional service method
     * (use findById + mapToResponse directly instead to avoid detached entity issues).
     */
    @Cacheable(value = "auctions", key = "#id")
    @Transactional(readOnly = true)
    public AuctionDto.AuctionResponse getAuctionById(Long id) {
        Auction auction = auctionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Auction not found: " + id));
        return mapToResponse(auction);
    }

    @CacheEvict(value = "auctions", key = "#id")
    public void evictAuctionCache(Long id) { /* annotation does the work */ }

    @CacheEvict(value = "marketplace", allEntries = true)
    public void evictMarketplaceCache() { /* annotation does the work */ }

    /**
     * Maps a MANAGED (within-transaction) Auction entity to DTO.
     * Safe to call inside any @Transactional service method.
     */
    public AuctionDto.AuctionResponse mapToResponse(Auction auction) {
        return AuctionDto.AuctionResponse.builder()
                .id(auction.getId())
                .cropId(auction.getCrop().getId())
                .cropName(auction.getCrop().getName())
                .cropDescription(auction.getCrop().getDescription())
                .basePrice(auction.getCrop().getBasePrice())
                .cropUnit(auction.getCrop().getUnit())
                .cropQuantity(auction.getCrop().getQuantity())
                .cropImageUrl(auction.getCrop().getImageUrl())
                .farmerName(auction.getCrop().getFarmer().getName())
                .startTime(auction.getStartTime())
                .endTime(auction.getEndTime())
                .currentHighestBid(auction.getCurrentHighestBid())
                .status(auction.getStatus().name())
                .winnerId(auction.getWinner() != null ? auction.getWinner().getId() : null)
                .winnerName(auction.getWinner() != null ? auction.getWinner().getName() : null)
                .build();
    }
}
