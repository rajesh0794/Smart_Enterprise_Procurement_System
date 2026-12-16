package com.eps.repository.common;

import com.eps.entity.common.OutboxEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OutboxEventRepository extends JpaRepository<OutboxEvent, String> {
    List<OutboxEvent> findTop50ByStatusOrderByCreatedAtAsc(String status);
    List<OutboxEvent> findTop100ByOrderByCreatedAtDesc();

    @Query(value = "SELECT * FROM outbox_event WHERE status = 'PENDING' ORDER BY created_at ASC LIMIT 20 FOR UPDATE SKIP LOCKED", nativeQuery = true)
    List<OutboxEvent> lockNextPendingBatch();
}
