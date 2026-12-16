package com.eps.repository.auth;

import com.eps.entity.auth.LoginAttemptLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LoginAttemptLogRepository extends JpaRepository<LoginAttemptLog, Long> {
    List<LoginAttemptLog> findTop100ByOrderByAttemptedAtDesc();
}
