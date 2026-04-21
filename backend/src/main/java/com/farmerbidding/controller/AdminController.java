package com.farmerbidding.controller;

import com.farmerbidding.dto.AuctionDto;
import com.farmerbidding.dto.CropDto;
import com.farmerbidding.entity.User;
import com.farmerbidding.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/crops/pending")
    public ResponseEntity<List<CropDto.CropResponse>> getPendingCrops() {
        return ResponseEntity.ok(adminService.getPendingCrops());
    }

    @PutMapping("/crops/{id}/approve")
    public ResponseEntity<AuctionDto.AuctionResponse> approveCrop(
            @PathVariable Long id,
            @RequestBody(required = false) AuctionDto.ScheduleAuctionRequest scheduleRequest) {
        if (scheduleRequest == null) {
            scheduleRequest = new AuctionDto.ScheduleAuctionRequest();
        }
        return ResponseEntity.ok(adminService.approveCrop(id, scheduleRequest));
    }

    @PutMapping("/crops/{id}/reject")
    public ResponseEntity<CropDto.CropResponse> rejectCrop(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.rejectCrop(id));
    }

    @GetMapping("/auctions")
    public ResponseEntity<List<AuctionDto.AuctionResponse>> getAllAuctions() {
        return ResponseEntity.ok(adminService.getAllAuctions());
    }

    @PutMapping("/auctions/{id}/end")
    public ResponseEntity<AuctionDto.AuctionResponse> endAuction(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.endAuction(id));
    }

    @GetMapping("/users")
    public ResponseEntity<List<User>> getAllUsers() {
        return ResponseEntity.ok(adminService.getAllUsers());
    }
}
