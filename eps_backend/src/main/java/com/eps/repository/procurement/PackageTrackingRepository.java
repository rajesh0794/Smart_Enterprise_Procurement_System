package com.eps.repository.procurement;

import com.eps.entity.procurement.PackageTracking;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

import java.util.Optional;

public interface PackageTrackingRepository extends JpaRepository<PackageTracking, Long> {
    List<PackageTracking> findByPurchaseOrder_PoIdIn(List<Long> ids);

    Optional<PackageTracking> findByPurchaseOrder_PoId(Long poId);
}