package com.eps.service.common;

import com.eps.entity.common.OutboxEvent;
import com.eps.entity.common.ProcessedEvent;
import com.eps.repository.common.OutboxEventRepository;
import com.eps.repository.common.ProcessedEventRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * Scheduled Outbox Relay implementing atomic PostgreSQL row locking
 * (SELECT ... FOR UPDATE SKIP LOCKED), idempotent consumer deduplication via
 * processed_event, dead-letter handling after 3 retries, email/notification dispatch,
 * and live SSE push updates.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OutboxRelayService {

    private static final String CONSUMER_GROUP = "eps-notification-consumer";
    private static final int MAX_RETRIES = 3;

    private final OutboxEventRepository outboxEventRepository;
    private final ProcessedEventRepository processedEventRepository;
    private final NotificationService notificationService;
    private final SseNotificationHub sseNotificationHub;
    private final ObjectMapper objectMapper;

    @Scheduled(fixedDelay = 4000)
    @Transactional
    public void relayPendingEvents() {
        List<OutboxEvent> batch = outboxEventRepository.lockNextPendingBatch();
        for (OutboxEvent event : batch) {
            try {
                if (!processedEventRepository.existsByEventIdAndConsumerGroup(event.getEventId(), CONSUMER_GROUP)) {
                    dispatchEvent(event);
                    processedEventRepository.save(ProcessedEvent.builder()
                            .eventId(event.getEventId())
                            .consumerGroup(CONSUMER_GROUP)
                            .build());
                }
                event.setStatus("SENT");
                event.setPublishedAt(LocalDateTime.now());
                event.setLastError(null);
            } catch (Exception ex) {
                int attempts = (event.getRetryCount() == null ? 0 : event.getRetryCount()) + 1;
                event.setRetryCount(attempts);
                String msg = ex.getMessage() == null ? ex.getClass().getSimpleName() : ex.getMessage();
                event.setLastError(msg.length() > 480 ? msg.substring(0, 480) : msg);
                if (attempts >= MAX_RETRIES) {
                    event.setStatus("DEAD_LETTER");
                    log.error("Outbox event {} moved to DEAD_LETTER after {} retries: {}", event.getEventId(), attempts, msg);
                } else {
                    log.warn("Outbox event {} dispatch retry {}/{}: {}", event.getEventId(), attempts, MAX_RETRIES, msg);
                }
            }
            outboxEventRepository.save(event);
        }
    }

    private void dispatchEvent(OutboxEvent event) {
        Map<String, Object> payload = parsePayload(event.getPayload());
        Long targetUserId = extractLong(payload, "requestedById");
        if (targetUserId == null) {
            targetUserId = extractLong(payload, "approvedById");
        }
        Long refId = extractLong(payload, "requisitionId");
        if (refId == null) {
            refId = extractLong(payload, "requestId");
        }
        String reqNumber = String.valueOf(payload.getOrDefault("requestNumber", event.getAggregateId()));
        String status = String.valueOf(payload.getOrDefault("status", event.getEventType()));

        String title = switch (event.getTopic()) {
            case "requisition.submitted" -> "Requisition Submitted · " + reqNumber;
            case "requisition.approved" -> "Requisition Approved · " + reqNumber;
            case "requisition.rejected" -> "Requisition Update · " + reqNumber;
            default -> "Procurement Event · " + event.getEventType();
        };
        String message = "Requisition " + reqNumber + " transitioned to " + status + " (stage update).";

        if (targetUserId != null && targetUserId > 0) {
            try {
                notificationService.createAndSendNotification(targetUserId, title, message, "PURCHASE_REQUISITION", refId);
            } catch (Exception ex) {
                log.debug("Notification/email skipped for user {}: {}", targetUserId, ex.getMessage());
            }
        }

        sseNotificationHub.broadcast("notification", Map.of(
                "eventId", event.getEventId(),
                "topic", event.getTopic(),
                "title", title,
                "message", message,
                "status", status
        ));
    }

    private Map<String, Object> parsePayload(String raw) {
        try {
            return objectMapper.readValue(raw, new TypeReference<>() {});
        } catch (Exception e) {
            return Map.of();
        }
    }

    private Long extractLong(Map<String, Object> map, String key) {
        Object val = map.get(key);
        if (val == null) return null;
        try {
            return Long.valueOf(String.valueOf(val));
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
