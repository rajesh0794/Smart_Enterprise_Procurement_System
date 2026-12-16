package com.eps.controller.common;

import com.eps.entity.common.Notification;
import com.eps.entity.common.OutboxEvent;
import com.eps.exception.ResourceNotFoundException;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.common.NotificationRepository;
import com.eps.repository.common.OutboxEventRepository;
import com.eps.repository.procurement.PurchaseOrderRepository;
import com.eps.repository.procurement.PurchaseRequisitionRepository;
import com.eps.repository.supplier.SupplierRepository;
import com.eps.service.common.OutboxRelayService;
import com.eps.service.common.SseNotificationHub;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class GlobalSearchAndNotificationController {

    private final ProductRepository productRepository;
    private final SupplierRepository supplierRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final PurchaseRequisitionRepository requisitionRepository;
    private final NotificationRepository notificationRepository;
    private final OutboxEventRepository outboxEventRepository;
    private final SseNotificationHub sseNotificationHub;
    private final OutboxRelayService outboxRelayService;

    @GetMapping("/search")
    @Transactional(readOnly = true)
    public Map<String, Object> search(@RequestParam(defaultValue = "") String q) {
        String term = q.trim().toLowerCase();
        if (term.isEmpty()) {
            return Map.of("products", List.of(), "suppliers", List.of(), "purchaseOrders", List.of(), "requisitions", List.of());
        }

        var products = productRepository.findAll().stream()
                .filter(p -> contains(p.getProductName(), term) || contains(p.getSku(), term) || contains(p.getBrand(), term))
                .limit(6)
                .map(p -> Map.<String, Object>of("id", p.getProductId(), "title", p.getProductName(), "subtitle", p.getSku() != null ? p.getSku() : "Product"))
                .toList();

        var suppliers = supplierRepository.findAll().stream()
                .filter(s -> contains(s.getSupplierName(), term) || contains(s.getEmail(), term) || contains(s.getCity(), term))
                .limit(6)
                .map(s -> Map.<String, Object>of("id", s.getSupplierId(), "title", s.getSupplierName(), "subtitle", s.getCity() != null ? s.getCity() : "Supplier"))
                .toList();

        var orders = purchaseOrderRepository.findAll().stream()
                .filter(po -> contains(po.getPoNumber(), term) || contains(po.getStatus(), term))
                .limit(6)
                .map(po -> Map.<String, Object>of("id", po.getPoId(), "title", po.getPoNumber(), "subtitle", po.getStatus()))
                .toList();

        var reqs = requisitionRepository.findAll().stream()
                .filter(r -> contains(r.getRequestNumber(), term) || contains(r.getRemarks(), term) || contains(r.getStatus(), term))
                .limit(6)
                .map(r -> Map.<String, Object>of("id", r.getRequestId(), "title", r.getRequestNumber(), "subtitle", r.getStatus()))
                .toList();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("products", products);
        out.put("suppliers", suppliers);
        out.put("purchaseOrders", orders);
        out.put("requisitions", reqs);
        return out;
    }

    @GetMapping("/notifications/unread-count")
    @Transactional(readOnly = true)
    public Map<String, Long> unreadCount(@RequestParam(required = false) Long userId) {
        long count = notificationRepository.findAll().stream()
                .filter(n -> !Boolean.TRUE.equals(n.getIsRead()))
                .filter(n -> userId == null || (n.getUser() != null && Objects.equals(n.getUser().getUserId(), userId)))
                .count();
        return Map.of("unreadCount", count);
    }

    @PatchMapping("/notifications/{id}/read")
    @Transactional
    public Notification markAsRead(@PathVariable Long id) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found with id: " + id));
        notification.setIsRead(true);
        return notificationRepository.save(notification);
    }

    @GetMapping(value = "/notifications/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamNotifications() {
        return sseNotificationHub.register();
    }

    @GetMapping("/outbox-events")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN','AUDITOR','PROCUREMENT_HEAD')")
    @Transactional(readOnly = true)
    public List<OutboxEvent> listOutboxEvents() {
        return outboxEventRepository.findTop100ByOrderByCreatedAtDesc();
    }

    @PostMapping("/outbox-events/{eventId}/retry")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @Transactional
    public OutboxEvent retryOutboxEvent(@PathVariable String eventId) {
        OutboxEvent event = outboxEventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("OutboxEvent not found: " + eventId));
        event.setStatus("PENDING");
        event.setLastError(null);
        OutboxEvent saved = outboxEventRepository.save(event);
        outboxRelayService.relayPendingEvents();
        return outboxEventRepository.findById(eventId).orElse(saved);
    }

    private boolean contains(String source, String term) {
        return source != null && source.toLowerCase().contains(term);
    }
}
