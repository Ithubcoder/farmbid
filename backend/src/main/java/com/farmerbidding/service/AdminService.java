package com.farmerbidding.service;

import com.farmerbidding.dto.AuctionDto;
import com.farmerbidding.dto.BidDto;
import com.farmerbidding.dto.CropDto;
import com.farmerbidding.entity.Auction;
import com.farmerbidding.entity.Crop;
import com.farmerbidding.entity.User;
import com.farmerbidding.exception.BadRequestException;
import com.farmerbidding.exception.ResourceNotFoundException;
import com.farmerbidding.repository.AuctionRepository;
import com.farmerbidding.repository.CropRepository;
import com.farmerbidding.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Caching;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AdminService {

    private final CropRepository cropRepository;
    private final AuctionRepository auctionRepository;
    private final UserRepository userRepository;
    private final AuctionService auctionService;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional(readOnly = true)
    public List<CropDto.CropResponse> getPendingCrops() {
        return cropRepository.findByStatus(Crop.Status.PENDING)
                .stream().map(this::mapCropToResponse).collect(Collectors.toList());
    }

    /**
     * Approves a crop and creates a 7-day auction (extended from 24h to give room for bidding).
     */
    @Transactional
    @CacheEvict(value = "marketplace", allEntries = true)
    public AuctionDto.AuctionResponse approveCrop(Long cropId, AuctionDto.ScheduleAuctionRequest scheduleRequest) {
        Crop crop = cropRepository.findById(cropId)
                .orElseThrow(() -> new ResourceNotFoundException("Crop not found: " + cropId));

        if (crop.getStatus() != Crop.Status.PENDING) {
            throw new BadRequestException("Crop is not in PENDING status");
        }

        crop.setStatus(Crop.Status.APPROVED);
        cropRepository.save(crop);

        LocalDateTime startTime = (scheduleRequest != null && scheduleRequest.getStartTime() != null)
                ? scheduleRequest.getStartTime() : LocalDateTime.now();
        // Default: 7 days instead of 24h so newly approved auctions don't expire immediately
        LocalDateTime endTime = (scheduleRequest != null && scheduleRequest.getEndTime() != null)
                ? scheduleRequest.getEndTime() : LocalDateTime.now().plusDays(7);

        Auction auction = Auction.builder()
                .crop(crop)
                .startTime(startTime)
                .endTime(endTime)
                .currentHighestBid(BigDecimal.ZERO)
                .status(Auction.Status.ACTIVE)
                .build();
        // version is handled by @Version — Hibernate sets it to 0 on first save
        auctionRepository.save(auction);

        return auctionService.mapToResponse(auction);
    }

    @Transactional
    public CropDto.CropResponse rejectCrop(Long cropId) {
        Crop crop = cropRepository.findById(cropId)
                .orElseThrow(() -> new ResourceNotFoundException("Crop not found: " + cropId));
        crop.setStatus(Crop.Status.REJECTED);
        cropRepository.save(crop);
        return mapCropToResponse(crop);
    }

    @Transactional(readOnly = true)
    public List<AuctionDto.AuctionResponse> getAllAuctions() {
        return auctionRepository.findAll()
                .stream().map(auctionService::mapToResponse).collect(Collectors.toList());
    }

    /**
     * Ends an auction — marks it ENDED, marks crop SOLD if there's a winner,
     * broadcasts the auction-ended WebSocket event to all live users.
     */
    @Transactional
    @Caching(evict = {
        @CacheEvict(value = "auctions",    key = "#auctionId"),
        @CacheEvict(value = "marketplace", allEntries = true)
    })
    public AuctionDto.AuctionResponse endAuction(Long auctionId) {
        // Fetch with EAGER associations to avoid LazyInitializationException
        Auction auction = auctionRepository.findById(auctionId)
                .orElseThrow(() -> new ResourceNotFoundException("Auction not found: " + auctionId));

        if (auction.getStatus() == Auction.Status.ENDED) {
            throw new BadRequestException("Auction is already ended");
        }

        auction.setStatus(Auction.Status.ENDED);
        // Set endTime to now so future checks don't treat it as active
        auction.setEndTime(LocalDateTime.now());
        auctionRepository.save(auction);

        // Mark crop as SOLD if there was a winning bidder
        Crop crop = auction.getCrop();
        String winnerName = null;
        BigDecimal finalBid = auction.getCurrentHighestBid();

        if (auction.getWinner() != null) {
            crop.setStatus(Crop.Status.SOLD);
            cropRepository.save(crop);
            winnerName = auction.getWinner().getName();
        }

        // Build response WITHIN the transaction (all lazy loads resolved)
        AuctionDto.AuctionResponse response = auctionService.mapToResponse(auction);

        // Broadcast auction-ended event via WebSocket so all browser tabs update instantly
        BidDto.AuctionEndedMessage endedMsg = BidDto.AuctionEndedMessage.builder()
                .auctionId(auctionId)
                .winnerName(winnerName)
                .finalBid(finalBid)
                .endedAt(LocalDateTime.now().toString())
                .build();

        messagingTemplate.convertAndSend("/topic/auction-ended/" + auctionId, endedMsg);
        log.info("Auction {} ended. Winner: {} | Final bid: ₹{}", auctionId, winnerName, finalBid);

        return response;
    }

    @Transactional(readOnly = true)
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    private CropDto.CropResponse mapCropToResponse(Crop crop) {
        return CropDto.CropResponse.builder()
                .id(crop.getId())
                .name(crop.getName())
                .description(crop.getDescription())
                .quantity(crop.getQuantity())
                .unit(crop.getUnit())
                .basePrice(crop.getBasePrice())
                .imageUrl(crop.getImageUrl())
                .status(crop.getStatus().name())
                .farmerId(crop.getFarmer().getId())
                .farmerName(crop.getFarmer().getName())
                .createdAt(crop.getCreatedAt() != null ? crop.getCreatedAt().toString() : null)
                .build();
    }
}
