package com.farmerbidding.service;

import com.farmerbidding.dto.CropDto;
import com.farmerbidding.entity.Crop;
import com.farmerbidding.entity.User;
import com.farmerbidding.exception.BadRequestException;
import com.farmerbidding.exception.ResourceNotFoundException;
import com.farmerbidding.repository.CropRepository;
import com.farmerbidding.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CropService {

    private final CropRepository cropRepository;
    private final UserRepository userRepository;

    @Transactional
    public CropDto.CropResponse listCrop(CropDto.CreateRequest request) {
        User farmer = getCurrentUser();
        Crop crop = Crop.builder()
                .farmer(farmer)
                .name(request.getName())
                .description(request.getDescription())
                .quantity(request.getQuantity())
                .unit(request.getUnit())
                .basePrice(request.getBasePrice())
                .imageUrl(request.getImageUrl())
                .status(Crop.Status.PENDING)
                .build();
        cropRepository.save(crop);
        return mapToResponse(crop);
    }

    /**
     * Returns all crops for the currently authenticated farmer.
     * @Transactional(readOnly=true) keeps the session open so getFarmer() lazy proxy resolves.
     */
    @Transactional(readOnly = true)
    public List<CropDto.CropResponse> getMyCrops() {
        User farmer = getCurrentUser();
        return cropRepository.findByFarmer(farmer)
                .stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<CropDto.CropResponse> getMarketplace() {
        return cropRepository.findByStatus(Crop.Status.APPROVED)
                .stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public CropDto.CropResponse getCropById(Long id) {
        return mapToResponse(findCropById(id));
    }

    @Transactional
    public CropDto.CropResponse updateCrop(Long id, CropDto.CreateRequest request) {
        User farmer = getCurrentUser();
        Crop crop = findCropById(id);
        if (!crop.getFarmer().getId().equals(farmer.getId())) {
            throw new BadRequestException("You can only update your own crops");
        }
        if (crop.getStatus() != Crop.Status.PENDING) {
            throw new BadRequestException("Cannot edit an approved or rejected crop");
        }
        crop.setName(request.getName());
        crop.setDescription(request.getDescription());
        crop.setQuantity(request.getQuantity());
        crop.setUnit(request.getUnit());
        crop.setBasePrice(request.getBasePrice());
        crop.setImageUrl(request.getImageUrl());
        cropRepository.save(crop);
        return mapToResponse(crop);
    }

    @Transactional
    public void deleteCrop(Long id) {
        User farmer = getCurrentUser();
        Crop crop = findCropById(id);
        if (!crop.getFarmer().getId().equals(farmer.getId())) {
            throw new BadRequestException("You can only delete your own crops");
        }
        cropRepository.delete(crop);
    }

    @Transactional(readOnly = true)
    public Crop findCropById(Long id) {
        return cropRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Crop not found with id: " + id));
    }

    private CropDto.CropResponse mapToResponse(Crop crop) {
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

    public User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + email));
    }
}
