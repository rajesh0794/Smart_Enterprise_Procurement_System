package com.eps.controller.common;

import com.eps.dto.common.NotificationDto;
import com.eps.service.common.NotificationService;
import com.eps.security.EpsPrincipal;
import com.eps.service.common.SseNotificationHub;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService service;
    private final SseNotificationHub hub;

    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount(@AuthenticationPrincipal EpsPrincipal principal) {
        return Map.of("unreadCount", "SUPPLIER".equals(principal.role()) ? 0L : service.unreadCount(principal.userId()));
    }

    @PatchMapping("/{id}/read")
    @PreAuthorize("!hasRole('SUPPLIER')")
    public NotificationDto markAsRead(@PathVariable Long id, @AuthenticationPrincipal EpsPrincipal principal) {
        return service.markAsRead(id, principal.userId());
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @PreAuthorize("!hasRole('SUPPLIER')")
    public SseEmitter streamNotifications(@AuthenticationPrincipal EpsPrincipal principal) {
        return hub.register(principal.userId());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ResponseEntity<NotificationDto> create(@RequestBody NotificationDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createAndSendNotification(
                dto.getUserId(), dto.getTitle(), dto.getMessage(), dto.getReferenceType(), dto.getReferenceId()));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ResponseEntity<NotificationDto> update(@PathVariable Long id, @RequestBody NotificationDto dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    @GetMapping("/{id}")
    @PreAuthorize("!hasRole('SUPPLIER')")
    public ResponseEntity<NotificationDto> getById(@PathVariable Long id, @AuthenticationPrincipal EpsPrincipal principal) {
        return ResponseEntity.ok(service.getById(id, principal.userId()));
    }

    @GetMapping
    public ResponseEntity<List<NotificationDto>> getAll(@AuthenticationPrincipal EpsPrincipal principal) {
        return ResponseEntity.ok("SUPPLIER".equals(principal.role()) ? List.of() : service.getAll(principal.userId()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
