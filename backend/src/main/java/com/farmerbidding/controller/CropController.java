package com.farmerbidding.controller;

import com.farmerbidding.dto.CropDto;
import com.farmerbidding.service.CropService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/crops")
@RequiredArgsConstructor
public class CropController {

    private final CropService cropService;

    @PostMapping
    @PreAuthorize("hasRole('FARMER')")
    public ResponseEntity<CropDto.CropResponse> listCrop(@Valid @RequestBody CropDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(cropService.listCrop(request));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('FARMER')")
    public ResponseEntity<List<CropDto.CropResponse>> getMyCrops() {
        return ResponseEntity.ok(cropService.getMyCrops());
    }

    @GetMapping("/marketplace")
    public ResponseEntity<List<CropDto.CropResponse>> getMarketplace() {
        return ResponseEntity.ok(cropService.getMarketplace());
    }

    @GetMapping("/{id}")
    public ResponseEntity<CropDto.CropResponse> getCropById(@PathVariable Long id) {
        return ResponseEntity.ok(cropService.getCropById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('FARMER')")
    public ResponseEntity<CropDto.CropResponse> updateCrop(@PathVariable Long id,
                                                            @Valid @RequestBody CropDto.CreateRequest request) {
        return ResponseEntity.ok(cropService.updateCrop(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('FARMER')")
    public ResponseEntity<Void> deleteCrop(@PathVariable Long id) {
        cropService.deleteCrop(id);
        return ResponseEntity.noContent().build();
    }
}
