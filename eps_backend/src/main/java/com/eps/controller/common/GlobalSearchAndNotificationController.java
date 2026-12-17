package com.eps.controller.common;

import com.eps.entity.common.OutboxEvent;
import com.eps.exception.ResourceNotFoundException;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.common.OutboxEventRepository;
import com.eps.repository.procurement.PurchaseOrderRepository;
import com.eps.repository.procurement.PurchaseRequisitionRepository;
import com.eps.repository.supplier.SupplierRepository;
import com.eps.service.common.OutboxRelayService;
import com.eps.security.RequisitionAccess;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class GlobalSearchAndNotificationController {

    private final RequisitionAccess access;
    private final ProductRepository productRepository;
    private final SupplierRepository supplierRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final PurchaseRequisitionRepository requisitionRepository;
    private final OutboxEventRepository outboxEventRepository;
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

        var actor = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        boolean supplier = actor.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_SUPPLIER"));
        var reqs = supplier ? List.of() : requisitionRepository.findAll().stream()
                .filter(access.visible())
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
