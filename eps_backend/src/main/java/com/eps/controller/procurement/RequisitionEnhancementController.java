package com.eps.controller.procurement;

import com.eps.entity.procurement.PurchaseRequisition;
import com.eps.entity.procurement.RequisitionComment;
import com.eps.exception.ResourceNotFoundException;
import com.eps.repository.procurement.PurchaseRequisitionRepository;
import com.eps.repository.procurement.RequisitionCommentRepository;
import com.eps.service.common.OutboxService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/purchase-requisitions")
@RequiredArgsConstructor
public class RequisitionEnhancementController {

    private final RequisitionCommentRepository commentRepository;
    private final PurchaseRequisitionRepository requisitionRepository;
    private final OutboxService outboxService;

    @GetMapping("/{id}/comments")
    @Transactional(readOnly = true)
    public List<RequisitionComment> listComments(@PathVariable Long id) {
        return commentRepository.findByRequestIdOrderByCreatedAtAsc(id);
    }

    @PostMapping("/{id}/comments")
    @Transactional
    public ResponseEntity<RequisitionComment> addComment(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        if (!requisitionRepository.existsById(id)) {
            throw new ResourceNotFoundException("PurchaseRequisition not found with id: " + id);
        }
        RequisitionComment comment = RequisitionComment.builder()
                .requestId(id)
                .authorId(body.get("authorId") == null ? null : Long.valueOf(String.valueOf(body.get("authorId"))))
                .authorName(String.valueOf(body.getOrDefault("authorName", "User")))
                .authorRole(String.valueOf(body.getOrDefault("authorRole", "EMPLOYEE")))
                .body(String.valueOf(body.getOrDefault("body", "")))
                .build();
        return ResponseEntity.status(HttpStatus.CREATED).body(commentRepository.save(comment));
    }

    @PostMapping("/{id}/withdraw")
    @Transactional
    public ResponseEntity<Map<String, Object>> withdraw(@PathVariable Long id) {
        PurchaseRequisition req = requisitionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PurchaseRequisition not found with id: " + id));
        req.setStatus("WITHDRAWN");
        requisitionRepository.save(req);
        outboxService.publish("PurchaseRequisition", String.valueOf(id), "requisition.rejected", "REQUISITION_WITHDRAWN",
                Map.of("requestId", id, "status", "WITHDRAWN"));
        return ResponseEntity.ok(Map.of("requestId", id, "status", req.getStatus()));
    }

    @PostMapping("/{id}/resubmit")
    @Transactional
    public ResponseEntity<Map<String, Object>> resubmit(@PathVariable Long id) {
        PurchaseRequisition req = requisitionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PurchaseRequisition not found with id: " + id));
        req.setStatus("PENDING_APPROVAL");
        req.setIsDraft(false);
        requisitionRepository.save(req);
        outboxService.publish("PurchaseRequisition", String.valueOf(id), "requisition.submitted", "REQUISITION_RESUBMITTED",
                Map.of("requestId", id, "status", "PENDING_APPROVAL"));
        return ResponseEntity.ok(Map.of("requestId", id, "status", req.getStatus()));
    }
}
