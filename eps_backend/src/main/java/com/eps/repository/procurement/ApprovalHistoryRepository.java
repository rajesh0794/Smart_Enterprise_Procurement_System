package com.eps.repository.procurement;

import com.eps.entity.procurement.ApprovalHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ApprovalHistoryRepository extends JpaRepository<ApprovalHistory, Long> {
    List<ApprovalHistory> findByPurchaseRequisition_RequestIdOrderByApprovalLevelAsc(Long requestId);
}
