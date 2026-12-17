package com.eps.repository.procurement;

import com.eps.entity.procurement.PurchaseRequisitionItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.EntityGraph;

import java.util.List;

@Repository
public interface PurchaseRequisitionItemRepository extends JpaRepository<PurchaseRequisitionItem, Long> {
    List<PurchaseRequisitionItem> findByPurchaseRequisition_RequestId(Long requestId);

    @EntityGraph(attributePaths = "product")
    List<PurchaseRequisitionItem> findByPurchaseRequisition_RequestIdInOrderByItemId(List<Long> requestIds);
}
