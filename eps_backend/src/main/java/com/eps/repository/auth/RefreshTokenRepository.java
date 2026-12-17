package com.eps.repository.auth;

import com.eps.entity.auth.RefreshToken;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<RefreshToken> findByToken(String token);
    List<RefreshToken> findBySubjectEmailIgnoreCaseAndRevokedFalse(String subjectEmail);
    void deleteBySubjectEmailIgnoreCase(String subjectEmail);
}
