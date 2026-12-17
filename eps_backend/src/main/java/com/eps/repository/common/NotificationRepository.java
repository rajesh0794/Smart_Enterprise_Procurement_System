package com.eps.repository.common;

import com.eps.entity.common.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByUser_UserIdOrderByNotificationIdDesc(Long userId);
    Optional<Notification> findByNotificationIdAndUser_UserId(Long id, Long userId);
    long countByUser_UserIdAndIsReadFalse(Long userId);
}
