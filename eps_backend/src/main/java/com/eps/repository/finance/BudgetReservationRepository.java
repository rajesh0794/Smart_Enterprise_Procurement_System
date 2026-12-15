package com.eps.repository.finance;

import com.eps.entity.finance.BudgetReservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BudgetReservationRepository extends JpaRepository<BudgetReservation, Long> {
    Optional<BudgetReservation> findByRequestId(Long requestId);
    List<BudgetReservation> findByBudgetIdAndStatus(Long budgetId, String status);
}
