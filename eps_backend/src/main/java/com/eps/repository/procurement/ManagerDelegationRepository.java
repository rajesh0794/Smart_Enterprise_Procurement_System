package com.eps.repository.procurement;

import com.eps.entity.procurement.ManagerDelegation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ManagerDelegationRepository extends JpaRepository<ManagerDelegation, Long> {
    Optional<ManagerDelegation> findFirstByManager_UserIdAndActiveTrueOrderByCreatedAtDesc(Long managerId);
    List<ManagerDelegation> findByDelegate_UserIdAndActiveTrue(Long delegateId);
}
