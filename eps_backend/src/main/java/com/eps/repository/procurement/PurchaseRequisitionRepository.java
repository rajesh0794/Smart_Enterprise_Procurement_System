package com.eps.repository.procurement;

import com.eps.entity.procurement.PurchaseRequisition;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PurchaseRequisitionRepository extends JpaRepository<PurchaseRequisition, Long> {
	List<PurchaseRequisition> findByRequestedBy_UserId(Long userId);
	List<PurchaseRequisition> findByDepartment_DepartmentId(Long departmentId);
	boolean existsByRequestNumber(String requestNumber);
}
