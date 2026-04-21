package com.farmerbidding.repository;

import com.farmerbidding.entity.Crop;
import com.farmerbidding.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CropRepository extends JpaRepository<Crop, Long> {
    List<Crop> findByFarmer(User farmer);
    List<Crop> findByStatus(Crop.Status status);
    List<Crop> findByFarmerAndStatus(User farmer, Crop.Status status);
}
