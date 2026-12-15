package com.eps.repository.common;

import com.eps.entity.common.ProcessedEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProcessedEventRepository extends JpaRepository<ProcessedEvent, ProcessedEvent.ProcessedEventId> {
    boolean existsByEventIdAndConsumerGroup(String eventId, String consumerGroup);
}
