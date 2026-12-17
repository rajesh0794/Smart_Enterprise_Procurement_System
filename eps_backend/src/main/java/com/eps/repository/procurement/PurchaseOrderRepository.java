package com.eps.repository.procurement;

import com.eps.entity.procurement.PurchaseOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import java.util.List;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {
    @EntityGraph(attributePaths = {"supplier", "purchaseRequisition"})
    List<PurchaseOrder> findByRequestedBy_UserIdOrderByPoIdDesc(Long userId);

    boolean existsByPurchaseRequisition_RequestId(Long requestId);
    Optional<PurchaseOrder> findByPoNumber(String poNumber);
}
