package com.eps.service.procurement.impl;

import com.eps.dto.procurement.PurchaseRequisitionDto;
import com.eps.dto.procurement.PurchaseRequisitionStatusRequest;
import com.eps.entity.finance.Budget;
import com.eps.entity.finance.BudgetReservation;
import com.eps.entity.organization.User;
import com.eps.entity.procurement.ApprovalHistory;
import com.eps.entity.procurement.PurchaseRequisition;
import com.eps.exception.BusinessRuleException;
import com.eps.repository.finance.BudgetRepository;
import com.eps.repository.finance.BudgetReservationRepository;
import com.eps.repository.organization.DepartmentRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.ApprovalHistoryRepository;
import com.eps.repository.procurement.PurchaseRequisitionRepository;
import com.eps.security.EpsPrincipal;
import com.eps.service.common.OutboxService;
import com.eps.service.procurement.PurchaseRequisitionService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class PurchaseRequisitionServiceImpl implements PurchaseRequisitionService {

    private final PurchaseRequisitionRepository repository;

    private final UserRepository requestedByRepository;

    private final DepartmentRepository departmentRepository;

        private final ApprovalHistoryRepository approvalHistoryRepository;

        private final BudgetRepository budgetRepository;

        private final BudgetReservationRepository budgetReservationRepository;

        private final OutboxService outboxService;

        private static final Set<String> APPROVAL_STATUSES = Set.of("APPROVED", "REJECTED");

    @Override
    public PurchaseRequisitionDto create(PurchaseRequisitionDto dto) {
                if (dto == null) {
                        throw new IllegalArgumentException("Requisition details are required.");
                }
                if (dto.getRequestNumber() == null || dto.getRequestNumber().isBlank()
                                || repository.existsByRequestNumber(dto.getRequestNumber())) {
                        dto.setRequestNumber(generateUniqueRequestNumber());
                }
        PurchaseRequisition entity = new PurchaseRequisition();
        applyDtoToEntity(dto, entity);
        PurchaseRequisition saved = repository.save(entity);
        outboxService.publish(
                "PurchaseRequisition",
                String.valueOf(saved.getRequestId()),
                "requisition.submitted",
                "requisition.submitted",
                Map.of(
                        "requisitionId", saved.getRequestId(),
                        "requestNumber", saved.getRequestNumber() != null ? saved.getRequestNumber() : "",
                        "status", saved.getStatus() != null ? saved.getStatus() : "PENDING",
                        "requestedById", saved.getRequestedBy() != null ? saved.getRequestedBy().getUserId() : 0L
                )
        );
        return toDto(saved);
    }

    @Override
    public PurchaseRequisitionDto update(Long id, PurchaseRequisitionDto dto) {
        PurchaseRequisition entity = repository.findById(id)
                .orElseThrow(() ->
                        new EntityNotFoundException("PurchaseRequisition not found with id: " + id));

        applyDtoToEntity(dto, entity);

        PurchaseRequisition saved = repository.save(entity);

        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PurchaseRequisitionDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() ->
                        new EntityNotFoundException("PurchaseRequisition not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PurchaseRequisitionDto> getAll() {
        return repository.findAll()
                .stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

        @Override
        @Transactional(readOnly = true)
        public List<PurchaseRequisitionDto> getByRequester(Long userId) {
                return repository.findByRequestedBy_UserId(userId).stream()
                                .map(this::toDto)
                                .collect(Collectors.toList());
        }

        @Override
        public PurchaseRequisitionDto updateStatus(Long id, PurchaseRequisitionStatusRequest request) {
                if (request == null || request.getStatus() == null
                                || !APPROVAL_STATUSES.contains(request.getStatus().toUpperCase())) {
                        throw new BusinessRuleException("Status must be APPROVED or REJECTED.");
                }

                PurchaseRequisition entity = repository.findById(id)
                                .orElseThrow(() -> new EntityNotFoundException("PurchaseRequisition not found with id: " + id));

                Authentication auth = SecurityContextHolder.getContext().getAuthentication();
                Long actingUserId = request.getApprovedById();
                String actingRole = null;
                if (auth != null && auth.getPrincipal() instanceof EpsPrincipal principal) {
                        if (principal.userId() != null) {
                                actingUserId = principal.userId();
                        }
                        actingRole = principal.role();
                }

                if (actingUserId == null) {
                        throw new BusinessRuleException("Authenticated approver is required.");
                }

                final Long approverId = actingUserId;
                User approver = requestedByRepository.findById(approverId)
                                .orElseThrow(() -> new EntityNotFoundException("Approver not found with id: " + approverId));
                if (actingRole == null && approver.getRole() != null) {
                        actingRole = approver.getRole().getRoleName();
                }
                String normalizedRole = actingRole == null ? "EMPLOYEE" : actingRole.trim().toUpperCase();

                // Separation of duties check 1: requester cannot approve or reject own request
                if (entity.getRequestedBy() != null && Objects.equals(entity.getRequestedBy().getUserId(), approver.getUserId())) {
                        throw new BusinessRuleException("Separation of duties violation: a requester cannot approve or reject their own requisition.");
                }

                // Separation of duties check 2: stage-role enforcement (Level 1 = MANAGER, Level 2 = FINANCE, Level 3 = PROCUREMENT_HEAD / ADMIN)
                int currentStage = entity.getCurrentStage() == null ? 1 : entity.getCurrentStage();
                validateStageAuthority(currentStage, normalizedRole);

                String requestedAction = request.getStatus().toUpperCase();
                if ("REJECTED".equals(requestedAction)) {
                        entity.setStatus("REJECTED");
                        releaseReservedBudgetIfAny(entity.getRequestId());
                } else {
                        if (currentStage == 1) {
                                entity.setCurrentStage(2);
                                entity.setStatus("IN_REVIEW");
                                entity.setSlaDueAt(LocalDateTime.now().plusHours(24));
                        } else if (currentStage == 2) {
                                reserveDepartmentBudget(entity);
                                entity.setCurrentStage(3);
                                entity.setStatus("IN_REVIEW");
                                entity.setSlaDueAt(LocalDateTime.now().plusHours(24));
                        } else {
                                entity.setStatus("APPROVED");
                                entity.setSlaDueAt(null);
                        }
                }

                approvalHistoryRepository.save(ApprovalHistory.builder()
                                .purchaseRequisition(entity)
                                .approvedBy(approver)
                                .approvalLevel(currentStage)
                                .status(ApprovalHistory.ApprovalStatus.valueOf(requestedAction))
                                .comments(request.getComments())
                                .build());

                PurchaseRequisition updated = repository.save(entity);
                String topic = "REJECTED".equalsIgnoreCase(requestedAction)
                                ? "requisition.rejected"
                                : ("APPROVED".equalsIgnoreCase(updated.getStatus()) ? "requisition.approved" : "requisition.submitted");
                outboxService.publish(
                                "PurchaseRequisition",
                                String.valueOf(updated.getRequestId()),
                                topic,
                                topic,
                                Map.of(
                                                "requisitionId", updated.getRequestId(),
                                                "requestNumber", updated.getRequestNumber() != null ? updated.getRequestNumber() : "",
                                                "status", updated.getStatus(),
                                                "stage", currentStage,
                                                "approvedById", approver.getUserId(),
                                                "requestedById", updated.getRequestedBy() != null ? updated.getRequestedBy().getUserId() : 0L
                                )
                );
                return toDto(updated);
        }

        private void validateStageAuthority(int stage, String role) {
                boolean allowed = switch (stage) {
                        case 1 -> "MANAGER".equals(role);
                        case 2 -> "FINANCE".equals(role);
                        default -> "PROCUREMENT_HEAD".equals(role);
                };
                if (!allowed) {
                        String expectedRole = stage == 1 ? "MANAGER" : stage == 2 ? "FINANCE" : "PROCUREMENT_HEAD";
                        throw new BusinessRuleException("Stage " + stage + " approval requires role " + expectedRole + ", not " + role + ".");
                }
        }

        private void reserveDepartmentBudget(PurchaseRequisition entity) {
                if (entity.getDepartment() == null) {
                        return;
                }
                budgetRepository.findAll().stream()
                                .filter(b -> b.getDepartment() != null && Objects.equals(b.getDepartment().getDepartmentId(), entity.getDepartment().getDepartmentId()))
                                .findFirst()
                                .ifPresent(budget -> {
                                        if (budgetReservationRepository.findByRequestId(entity.getRequestId()).isEmpty()) {
                                                BudgetReservation reservation = BudgetReservation.builder()
                                                                .budgetId(budget.getBudgetId())
                                                                .requestId(entity.getRequestId())
                                                                .amount(BigDecimal.valueOf(25000))
                                                                .status("RESERVED")
                                                                .build();
                                                budgetReservationRepository.save(reservation);
                                        }
                                });
        }

        private void releaseReservedBudgetIfAny(Long requestId) {
                budgetReservationRepository.findByRequestId(requestId).ifPresent(res -> {
                        res.setStatus("RELEASED");
                        budgetReservationRepository.save(res);
                });
        }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(PurchaseRequisitionDto dto,
                                  PurchaseRequisition entity) {

                if (dto.getRequestNumber() != null && !dto.getRequestNumber().isBlank()) {
                        entity.setRequestNumber(dto.getRequestNumber());
                } else if (entity.getRequestNumber() == null) {
                        entity.setRequestNumber(generateUniqueRequestNumber());
                }

        if (dto.getRequestedById() != null) {
            entity.setRequestedBy(
                    requestedByRepository.findById(dto.getRequestedById())
                            .orElseThrow(() ->
                                    new EntityNotFoundException(
                                            "User not found with id: "
                                                    + dto.getRequestedById()))
            );
        }

        if (dto.getDepartmentId() != null) {
            entity.setDepartment(
                    departmentRepository.findById(dto.getDepartmentId())
                            .orElseThrow(() ->
                                    new EntityNotFoundException(
                                            "Department not found with id: "
                                                    + dto.getDepartmentId()))
            );
                } else if (dto.getDepartmentName() != null && !dto.getDepartmentName().isBlank()) {
                        entity.setDepartment(departmentRepository.findByDepartmentNameIgnoreCase(dto.getDepartmentName())
                                        .orElseThrow(() -> new EntityNotFoundException("Department not found: " + dto.getDepartmentName())));
                } else if (entity.getDepartment() == null && entity.getRequestedBy() != null) {
                        entity.setDepartment(entity.getRequestedBy().getDepartment() != null
                                        ? entity.getRequestedBy().getDepartment()
                                        : departmentRepository.findAll().stream().findFirst()
                                        .orElseThrow(() -> new EntityNotFoundException("No department is configured for requisitions.")));
        }

        entity.setRequestDate(dto.getRequestDate());
        entity.setRequiredDate(dto.getRequiredDate());
        entity.setPriority(dto.getPriority());
        if (dto.getStatus() != null && !dto.getStatus().isBlank()) {
            entity.setStatus(dto.getStatus());
        }
        entity.setRemarks(dto.getRemarks());
        entity.setCreatedAt(dto.getCreatedAt());
        entity.setUpdatedAt(dto.getUpdatedAt());
    }

        private String generateUniqueRequestNumber() {
                String requestNumber;
                do {
                        requestNumber = "REQ-" + java.time.Year.now().getValue() + "-"
                                        + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
                } while (repository.existsByRequestNumber(requestNumber));
                return requestNumber;
        }

    private PurchaseRequisitionDto toDto(PurchaseRequisition entity) {

        PurchaseRequisitionDto dto = new PurchaseRequisitionDto();

        dto.setRequestId(entity.getRequestId());
        dto.setRequestNumber(entity.getRequestNumber());

        dto.setRequestedById(
                entity.getRequestedBy() != null
                        ? entity.getRequestedBy().getUserId()
                        : null
        );

        dto.setDepartmentId(
                entity.getDepartment() != null
                        ? entity.getDepartment().getDepartmentId()
                        : null
        );

        dto.setDepartmentName(
                entity.getDepartment() != null
                        ? entity.getDepartment().getDepartmentName()
                        : null
        );

        dto.setRequestDate(entity.getRequestDate());
        dto.setRequiredDate(entity.getRequiredDate());
        dto.setPriority(entity.getPriority());
        dto.setStatus(entity.getStatus());
        dto.setRemarks(entity.getRemarks());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());

        return dto;
    }
}
