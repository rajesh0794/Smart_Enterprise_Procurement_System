package com.eps.repository.procurement;

import com.eps.entity.procurement.PurchaseOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {
    boolean existsByPurchaseRequisition_RequestId(Long requestId);
    Optional<PurchaseOrder> findByPoNumber(String poNumber);
}
