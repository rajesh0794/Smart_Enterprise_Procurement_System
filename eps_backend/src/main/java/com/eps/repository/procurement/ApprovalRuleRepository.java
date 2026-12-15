package com.eps.repository.procurement;

import com.eps.entity.procurement.ApprovalRule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ApprovalRuleRepository extends JpaRepository<ApprovalRule, Long> {
}
