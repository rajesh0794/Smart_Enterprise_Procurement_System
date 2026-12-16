package com.eps.repository.common;

import com.eps.entity.common.SodViolationLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SodViolationLogRepository extends JpaRepository<SodViolationLog, Long> {
    List<SodViolationLog> findTop50ByOrderByAttemptedAtDesc();
}
