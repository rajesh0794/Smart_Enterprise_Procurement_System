package com.eps.service.common;

import com.eps.entity.common.OutboxEvent;
import com.eps.repository.common.OutboxEventRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OutboxService {

    private final OutboxEventRepository outboxEventRepository;
    private final ObjectMapper objectMapper;

    @Transactional
    public OutboxEvent publish(String aggregateType, String aggregateId, String topic, String eventType, Map<String, Object> payloadMap) {
        String jsonPayload;
        try {
            jsonPayload = objectMapper.writeValueAsString(payloadMap);
        } catch (Exception e) {
            jsonPayload = "{}";
        }
        OutboxEvent event = OutboxEvent.builder()
                .eventId(UUID.randomUUID().toString())
                .aggregateType(aggregateType)
                .aggregateId(String.valueOf(aggregateId))
                .topic(topic)
                .eventType(eventType)
                .payload(jsonPayload)
                .status("PENDING")
                .build();
        return outboxEventRepository.save(event);
    }
}
