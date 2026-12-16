package com.eps.service.procurement.impl;

import com.eps.dto.procurement.PurchaseRequisitionDto;
import com.eps.dto.procurement.PurchaseRequisitionItemDto;
import com.eps.dto.procurement.PurchaseRequisitionStatusRequest;
import com.eps.entity.common.SodViolationLog;
import com.eps.entity.common.SystemConfig;
import com.eps.entity.finance.Budget;
import com.eps.entity.finance.BudgetReservation;
import com.eps.entity.organization.Department;
import com.eps.entity.organization.User;
import com.eps.entity.procurement.ApprovalHistory;
import com.eps.entity.procurement.ManagerDelegation;
import com.eps.entity.procurement.PurchaseRequisition;
import com.eps.entity.procurement.PurchaseRequisitionItem;
import com.eps.exception.BusinessRuleException;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.common.SodViolationLogRepository;
import com.eps.repository.common.SystemConfigRepository;
import com.eps.repository.finance.BudgetRepository;
import com.eps.repository.finance.BudgetReservationRepository;
import com.eps.repository.organization.DepartmentRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.ApprovalHistoryRepository;
import com.eps.repository.procurement.ManagerDelegationRepository;
import com.eps.repository.procurement.PurchaseRequisitionItemRepository;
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
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(noRollbackFor = BusinessRuleException.class)
public class PurchaseRequisitionServiceImpl implements PurchaseRequisitionService {

    private final PurchaseRequisitionRepository repository;
    private final PurchaseRequisitionItemRepository itemRepository;
    private final ProductRepository productRepository;
    private final UserRepository requestedByRepository;
    private final DepartmentRepository departmentRepository;
    private final ApprovalHistoryRepository approvalHistoryRepository;
    private final BudgetRepository budgetRepository;
    private final BudgetReservationRepository budgetReservationRepository;
    private final OutboxService outboxService;
    private final SodViolationLogRepository sodViolationLogRepository;
    private final SystemConfigRepository systemConfigRepository;
    private final ManagerDelegationRepository managerDelegationRepository;

    private static final Set<String> APPROVAL_STATUSES = Set.of("APPROVED", "REJECTED", "CHANGES_REQUESTED");

    @Override
    public PurchaseRequisitionDto create(PurchaseRequisitionDto dto) {
        if (dto == null) {
            throw new IllegalArgumentException("Requisition details are required.");
        }
        if (dto.getRequestNumber() == null || dto.getRequestNumber().isBlank()
                || repository.existsByRequestNumber(dto.getRequestNumber())) {
            dto.setRequestNumber(generateUniqueRequestNumber());
        }
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof EpsPrincipal principal && principal.userId() != null && dto.getRequestedById() == null) {
            dto.setRequestedById(principal.userId());
        }

        PurchaseRequisition entity = new PurchaseRequisition();
        applyDtoToEntity(dto, entity);
        boolean isDraft = Boolean.TRUE.equals(dto.getIsDraft()) || "DRAFT".equalsIgnoreCase(dto.getStatus());
        entity.setIsDraft(isDraft);
        entity.setStatus(isDraft ? "DRAFT" : "PENDING_APPROVAL");
        entity.setCurrentStage(1);
        entity.setSlaDueAt(isDraft ? null : LocalDateTime.now().plusHours(getSlaHours()));

        if (entity.getCostCenter() == null && entity.getDepartment() != null) {
            entity.setCostCenter(entity.getDepartment().getCostCenter());
        }

        PurchaseRequisition saved = repository.save(entity);

        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            BigDecimal sub = BigDecimal.ZERO;
            for (PurchaseRequisitionItemDto itemDto : dto.getItems()) {
                PurchaseRequisitionItem item = new PurchaseRequisitionItem();
                item.setPurchaseRequisition(saved);
                if (itemDto.getProductId() != null) {
                    var product = productRepository.findById(itemDto.getProductId())
                            .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + itemDto.getProductId()));
                    item.setProduct(product);
                    if (itemDto.getEstimatedPrice() == null) {
                        itemDto.setEstimatedPrice(product.getPrice());
                    }
                }
                int qty = itemDto.getQuantity() != null && itemDto.getQuantity() > 0 ? itemDto.getQuantity() : 1;
                BigDecimal unitPrice = itemDto.getEstimatedPrice() != null ? itemDto.getEstimatedPrice() : BigDecimal.ZERO;
                item.setQuantity(qty);
                item.setEstimatedPrice(unitPrice);
                item.setRemarks(itemDto.getRemarks());
                itemRepository.save(item);
                sub = sub.add(unitPrice.multiply(BigDecimal.valueOf(qty)));
            }
            if (saved.getTotalAmount() == null || saved.getTotalAmount().compareTo(BigDecimal.ZERO) <= 0) {
                BigDecimal tax = sub.multiply(BigDecimal.valueOf(0.18)).setScale(2, RoundingMode.HALF_UP);
                saved.setTaxAmount(tax);
                saved.setTotalAmount(sub.add(tax));
                saved = repository.save(saved);
            }
        }

        if (!isDraft) {
            outboxService.publish(
                    "PurchaseRequisition",
                    String.valueOf(saved.getRequestId()),
                    "requisition.submitted",
                    "requisition.submitted",
                    Map.of(
                            "requisitionId", saved.getRequestId(),
                            "requestNumber", saved.getRequestNumber() != null ? saved.getRequestNumber() : "",
                            "status", saved.getStatus(),
                            "requestedById", saved.getRequestedBy() != null ? saved.getRequestedBy().getUserId() : 0L
                    )
            );
        }
        return toDto(saved);
    }

    @Override
    public PurchaseRequisitionDto update(Long id, PurchaseRequisitionDto dto) {
        PurchaseRequisition entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseRequisition not found with id: " + id));
        applyDtoToEntity(dto, entity);
        PurchaseRequisition saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PurchaseRequisitionDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseRequisition not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PurchaseRequisitionDto> getAll() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof EpsPrincipal principal && principal.userId() != null) {
            String role = principal.role() == null ? "EMPLOYEE" : principal.role().trim().toUpperCase();
            if ("EMPLOYEE".equals(role)) {
                return repository.findByRequestedBy_UserId(principal.userId()).stream()
                        .map(this::toDto)
                        .collect(Collectors.toList());
            }
            if ("MANAGER".equals(role)) {
                User manager = requestedByRepository.findById(principal.userId()).orElse(null);
                Set<Long> deptIds = new HashSet<>();
                if (manager != null && manager.getDepartment() != null) {
                    deptIds.add(manager.getDepartment().getDepartmentId());
                }
                for (ManagerDelegation d : managerDelegationRepository.findByDelegate_UserIdAndActiveTrue(principal.userId())) {
                    if (d.getManager() != null && d.getManager().getDepartment() != null) {
                        deptIds.add(d.getManager().getDepartment().getDepartmentId());
                    }
                }
                if (!deptIds.isEmpty()) {
                    return repository.findAll().stream()
                            .filter(pr -> pr.getDepartment() != null && deptIds.contains(pr.getDepartment().getDepartmentId()))
                            .map(this::toDto)
                            .collect(Collectors.toList());
                }
            }
        }
        return repository.findAll().stream()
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
            throw new BusinessRuleException("Status must be APPROVED, REJECTED, or CHANGES_REQUESTED.");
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

        // SoD check 1: requester cannot approve, reject, or request changes on own requisition
        if (entity.getRequestedBy() != null && Objects.equals(entity.getRequestedBy().getUserId(), approver.getUserId())) {
            logSodViolation(approver, normalizedRole, "REQUISITION_" + request.getStatus().toUpperCase(),
                    "PurchaseRequisition", entity.getRequestNumber(),
                    "Requester attempted to approve/reject their own requisition.");
            throw new BusinessRuleException("Separation of duties violation: a requester cannot approve or reject their own requisition.");
        }

        int currentStage = entity.getCurrentStage() == null ? 1 : entity.getCurrentStage();
        validateStageAuthority(currentStage, normalizedRole, approver, entity);

        String requestedAction = request.getStatus().toUpperCase();
        String comments = request.getComments() == null ? "" : request.getComments().trim();

        if (("REJECTED".equals(requestedAction) || "CHANGES_REQUESTED".equals(requestedAction)) && comments.isBlank()) {
            throw new BusinessRuleException("A comment explaining the reason is mandatory when rejecting or requesting changes.");
        }

        BigDecimal prTotal = resolveTotalAmount(entity);
        BigDecimal tier1Max = getConfigDecimal("threshold.tier1.max", BigDecimal.valueOf(50000));
        BigDecimal tier2Max = getConfigDecimal("threshold.tier2.max", BigDecimal.valueOf(500000));

        if ("REJECTED".equals(requestedAction)) {
            entity.setStatus("REJECTED");
            entity.setChangesRequestedNote(comments);
            entity.setSlaDueAt(null);
            releaseReservedBudgetIfAny(entity.getRequestId());
        } else if ("CHANGES_REQUESTED".equals(requestedAction)) {
            entity.setStatus("CHANGES_REQUESTED");
            entity.setChangesRequestedNote(comments);
            entity.setCurrentStage(1);
            entity.setSlaDueAt(null);
            releaseReservedBudgetIfAny(entity.getRequestId());
        } else {
            if (currentStage == 1) {
                entity.setCurrentStage(2);
                entity.setStatus("IN_REVIEW");
                entity.setChangesRequestedNote(null);
                entity.setSlaDueAt(LocalDateTime.now().plusHours(getSlaHours()));
            } else if (currentStage == 2) {
                if (request.getApprovedUnitPrice() != null && request.getApprovedUnitPrice().compareTo(BigDecimal.ZERO) > 0) {
                    List<PurchaseRequisitionItem> reqItems = itemRepository.findByPurchaseRequisition_RequestId(entity.getRequestId());
                    BigDecimal newSub = BigDecimal.ZERO;
                    for (PurchaseRequisitionItem ri : reqItems) {
                        ri.setEstimatedPrice(request.getApprovedUnitPrice());
                        itemRepository.save(ri);
                        int qty = ri.getQuantity() != null ? ri.getQuantity() : 1;
                        newSub = newSub.add(request.getApprovedUnitPrice().multiply(BigDecimal.valueOf(qty)));
                    }
                    BigDecimal newTax = newSub.multiply(BigDecimal.valueOf(0.18)).setScale(2, RoundingMode.HALF_UP);
                    prTotal = newSub.add(newTax);
                    entity.setTaxAmount(newTax);
                    entity.setTotalAmount(prTotal);
                } else if (request.getApprovedTotalAmount() != null && request.getApprovedTotalAmount().compareTo(BigDecimal.ZERO) > 0) {
                    prTotal = request.getApprovedTotalAmount();
                    entity.setTotalAmount(prTotal);
                }
                reserveDepartmentBudget(entity, prTotal);
                if (prTotal.compareTo(tier1Max) < 0) {
                    entity.setStatus("APPROVED");
                    entity.setSlaDueAt(null);
                } else {
                    entity.setCurrentStage(3);
                    entity.setStatus("IN_REVIEW");
                    entity.setSlaDueAt(LocalDateTime.now().plusHours(getSlaHours()));
                }
            } else {
                boolean hasSecondQuote = (entity.getSecondQuotationKey() != null && !entity.getSecondQuotationKey().isBlank())
                        || (entity.getSecondQuotationName() != null && !entity.getSecondQuotationName().isBlank());
                if (prTotal.compareTo(tier2Max) > 0 && !hasSecondQuote) {
                    throw new BusinessRuleException("Requisitions above ₹" + tier2Max.toPlainString()
                            + " require a mandatory second quotation attachment before Procurement Head sign-off.");
                }
                entity.setStatus("APPROVED");
                entity.setSlaDueAt(null);
            }
        }

        ApprovalHistory.ApprovalStatus histStatus = "REJECTED".equals(requestedAction) || "CHANGES_REQUESTED".equals(requestedAction)
                ? ApprovalHistory.ApprovalStatus.REJECTED
                : ApprovalHistory.ApprovalStatus.APPROVED;

        approvalHistoryRepository.save(ApprovalHistory.builder()
                .purchaseRequisition(entity)
                .approvedBy(approver)
                .approvalLevel(currentStage)
                .status(histStatus)
                .comments(comments.isBlank() ? ("Approved at Level " + currentStage) : comments)
                .build());

        PurchaseRequisition updated = repository.save(entity);
        String topic = ("REJECTED".equals(requestedAction) || "CHANGES_REQUESTED".equals(requestedAction))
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
                        "stage", updated.getCurrentStage() != null ? updated.getCurrentStage() : currentStage,
                        "approvedById", approver.getUserId(),
                        "approvedByName", fullName(approver),
                        "requestedById", updated.getRequestedBy() != null ? updated.getRequestedBy().getUserId() : 0L
                )
        );
        return toDto(updated);
    }

    private void validateStageAuthority(int stage, String role, User approver, PurchaseRequisition entity) {
        boolean allowed = switch (stage) {
            case 1 -> "MANAGER".equals(role);
            case 2 -> "FINANCE".equals(role);
            default -> "PROCUREMENT_HEAD".equals(role);
        };
        if (!allowed) {
            String expectedRole = stage == 1 ? "MANAGER" : stage == 2 ? "FINANCE" : "PROCUREMENT_HEAD";
            logSodViolation(approver, role, "STAGE_" + stage + "_APPROVAL",
                    "PurchaseRequisition", entity.getRequestNumber(),
                    "Role " + role + " attempted Stage " + stage + " approval (requires " + expectedRole + ").");
            throw new BusinessRuleException("Stage " + stage + " approval requires role " + expectedRole + ", not " + role + ".");
        }
        if (stage == 1 && entity.getDepartment() != null && approver.getDepartment() != null
                && !Objects.equals(entity.getDepartment().getDepartmentId(), approver.getDepartment().getDepartmentId())) {
            boolean delegated = managerDelegationRepository.findByDelegate_UserIdAndActiveTrue(approver.getUserId()).stream()
                    .anyMatch(d -> d.getManager() != null && d.getManager().getDepartment() != null
                            && Objects.equals(d.getManager().getDepartment().getDepartmentId(), entity.getDepartment().getDepartmentId()));
            if (!delegated) {
                throw new BusinessRuleException("Managers can only review requisitions within their own department.");
            }
        }
    }

    private void reserveDepartmentBudget(PurchaseRequisition entity, BigDecimal prTotal) {
        Department dept = entity.getDepartment();
        if (dept == null) return;

        Budget budget = budgetRepository.findAll().stream()
                .filter(b -> b.getDepartment() != null && Objects.equals(b.getDepartment().getDepartmentId(), dept.getDepartmentId()))
                .findFirst()
                .orElseThrow(() -> new BusinessRuleException("No active budget found for department: " + dept.getDepartmentName()));

        if (budgetReservationRepository.findByRequestId(entity.getRequestId()).isPresent()) {
            return;
        }

        BigDecimal allocated = budget.getAllocatedAmount() != null ? budget.getAllocatedAmount() : BigDecimal.ZERO;
        BigDecimal utilized = budget.getUtilizedAmount() != null ? budget.getUtilizedAmount() : BigDecimal.ZERO;
        BigDecimal alreadyReserved = budgetReservationRepository.findByBudgetIdAndStatus(budget.getBudgetId(), "RESERVED").stream()
                .map(r -> r.getAmount() != null ? r.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal available = allocated.subtract(utilized).subtract(alreadyReserved);
        if (available.compareTo(prTotal) < 0) {
            throw new BusinessRuleException("Insufficient department budget: Available ₹"
                    + available.toPlainString() + " is less than requested ₹" + prTotal.toPlainString() + ".");
        }

        BudgetReservation reservation = BudgetReservation.builder()
                .budgetId(budget.getBudgetId())
                .requestId(entity.getRequestId())
                .amount(prTotal)
                .status("RESERVED")
                .build();
        budgetReservationRepository.save(reservation);
    }

    private void releaseReservedBudgetIfAny(Long requestId) {
        budgetReservationRepository.findByRequestId(requestId).ifPresent(res -> {
            res.setStatus("RELEASED");
            budgetReservationRepository.save(res);
        });
    }

    private BigDecimal resolveTotalAmount(PurchaseRequisition entity) {
        if (entity.getTotalAmount() != null && entity.getTotalAmount().compareTo(BigDecimal.ZERO) > 0) {
            return entity.getTotalAmount();
        }
        List<PurchaseRequisitionItem> items = itemRepository.findByPurchaseRequisition_RequestId(entity.getRequestId());
        BigDecimal sub = items.stream()
                .map(it -> {
                    BigDecimal p = it.getEstimatedPrice() != null ? it.getEstimatedPrice() : BigDecimal.ZERO;
                    int q = it.getQuantity() != null ? it.getQuantity() : 1;
                    return p.multiply(BigDecimal.valueOf(q));
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal tax = entity.getTaxAmount() != null && entity.getTaxAmount().compareTo(BigDecimal.ZERO) > 0
                ? entity.getTaxAmount()
                : sub.multiply(BigDecimal.valueOf(0.18)).setScale(2, RoundingMode.HALF_UP);
        return sub.add(tax);
    }

    private void logSodViolation(User user, String role, String actionType, String targetType, String targetId, String reason) {
        sodViolationLogRepository.save(SodViolationLog.builder()
                .userId(user != null ? user.getUserId() : null)
                .userEmail(user != null ? user.getEmail() : null)
                .userRole(role)
                .actionType(actionType)
                .targetType(targetType)
                .targetId(targetId)
                .reason(reason)
                .build());
    }

    private BigDecimal getConfigDecimal(String key, BigDecimal fallback) {
        return systemConfigRepository.findById(key)
                .map(SystemConfig::getConfigValue)
                .map(v -> {
                    try {
                        return new BigDecimal(v.trim());
                    } catch (NumberFormatException e) {
                        return fallback;
                    }
                })
                .orElse(fallback);
    }

    private int getSlaHours() {
        return systemConfigRepository.findById("sla.approval.hours")
                .map(SystemConfig::getConfigValue)
                .map(v -> {
                    try {
                        return Integer.parseInt(v.trim());
                    } catch (NumberFormatException e) {
                        return 48;
                    }
                })
                .orElse(48);
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(PurchaseRequisitionDto dto, PurchaseRequisition entity) {
        if (dto.getRequestNumber() != null && !dto.getRequestNumber().isBlank()) {
            entity.setRequestNumber(dto.getRequestNumber());
        } else if (entity.getRequestNumber() == null) {
            entity.setRequestNumber(generateUniqueRequestNumber());
        }
        if (dto.getRequestedById() != null) {
            entity.setRequestedBy(requestedByRepository.findById(dto.getRequestedById())
                    .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + dto.getRequestedById())));
        }
        if (dto.getDepartmentId() != null) {
            entity.setDepartment(departmentRepository.findById(dto.getDepartmentId())
                    .orElseThrow(() -> new EntityNotFoundException("Department not found with id: " + dto.getDepartmentId())));
        } else if (dto.getDepartmentName() != null && !dto.getDepartmentName().isBlank()) {
            entity.setDepartment(departmentRepository.findByDepartmentNameIgnoreCase(dto.getDepartmentName())
                    .orElseThrow(() -> new EntityNotFoundException("Department not found: " + dto.getDepartmentName())));
        } else if (entity.getDepartment() == null && entity.getRequestedBy() != null) {
            entity.setDepartment(entity.getRequestedBy().getDepartment() != null
                    ? entity.getRequestedBy().getDepartment()
                    : departmentRepository.findAll().stream().findFirst()
                    .orElseThrow(() -> new EntityNotFoundException("No department is configured for requisitions.")));
        }

        if (dto.getCostCenter() != null) entity.setCostCenter(dto.getCostCenter());
        if (dto.getRequestDate() != null) entity.setRequestDate(dto.getRequestDate());
        if (dto.getRequiredDate() != null) entity.setRequiredDate(dto.getRequiredDate());
        if (dto.getPriority() != null) entity.setPriority(dto.getPriority());
        if (dto.getUrgency() != null) entity.setUrgency(dto.getUrgency());
        if (dto.getStatus() != null && !dto.getStatus().isBlank()) entity.setStatus(dto.getStatus());
        if (dto.getIsDraft() != null) entity.setIsDraft(dto.getIsDraft());
        if (dto.getTaxAmount() != null) entity.setTaxAmount(dto.getTaxAmount());
        if (dto.getTotalAmount() != null) entity.setTotalAmount(dto.getTotalAmount());
        if (dto.getJustification() != null) entity.setJustification(dto.getJustification());
        if (dto.getRemarks() != null) entity.setRemarks(dto.getRemarks());
        if (dto.getQuotationFileKey() != null) entity.setQuotationFileKey(dto.getQuotationFileKey());
        if (dto.getQuotationFileName() != null) entity.setQuotationFileName(dto.getQuotationFileName());
        if (dto.getSecondQuotationKey() != null) entity.setSecondQuotationKey(dto.getSecondQuotationKey());
        if (dto.getSecondQuotationName() != null) entity.setSecondQuotationName(dto.getSecondQuotationName());
        if (dto.getChangesRequestedNote() != null) entity.setChangesRequestedNote(dto.getChangesRequestedNote());
    }

    private String generateUniqueRequestNumber() {
        String requestNumber;
        do {
            requestNumber = "PR-" + java.time.Year.now().getValue() + "-"
                    + String.format("%04d", 150 + new Random().nextInt(800));
        } while (repository.existsByRequestNumber(requestNumber));
        return requestNumber;
    }

    private String fullName(User user) {
        if (user == null) return null;
        return (user.getFirstName() + " " + (user.getLastName() != null ? user.getLastName() : "")).trim();
    }

    private PurchaseRequisitionDto toDto(PurchaseRequisition entity) {
        PurchaseRequisitionDto dto = new PurchaseRequisitionDto();
        dto.setRequestId(entity.getRequestId());
        dto.setRequestNumber(entity.getRequestNumber());
        dto.setRequestedById(entity.getRequestedBy() != null ? entity.getRequestedBy().getUserId() : null);
        dto.setRequestedByName(fullName(entity.getRequestedBy()));
        dto.setDepartmentId(entity.getDepartment() != null ? entity.getDepartment().getDepartmentId() : null);
        dto.setDepartmentName(entity.getDepartment() != null ? entity.getDepartment().getDepartmentName() : null);
        dto.setCostCenter(entity.getCostCenter() != null ? entity.getCostCenter()
                : (entity.getDepartment() != null ? entity.getDepartment().getCostCenter() : null));
        dto.setRequestDate(entity.getRequestDate());
        dto.setRequiredDate(entity.getRequiredDate());
        dto.setPriority(entity.getPriority());
        dto.setUrgency(entity.getUrgency());
        dto.setStatus(entity.getStatus());
        dto.setCurrentStage(entity.getCurrentStage());
        dto.setSlaDueAt(entity.getSlaDueAt());
        dto.setIsDraft(entity.getIsDraft());
        dto.setJustification(entity.getJustification());
        dto.setRemarks(entity.getRemarks());
        dto.setQuotationFileKey(entity.getQuotationFileKey());
        dto.setQuotationFileName(entity.getQuotationFileName());
        dto.setSecondQuotationKey(entity.getSecondQuotationKey());
        dto.setSecondQuotationName(entity.getSecondQuotationName());
        dto.setChangesRequestedNote(entity.getChangesRequestedNote());

        List<PurchaseRequisitionItemDto> itemDtos = itemRepository.findByPurchaseRequisition_RequestId(entity.getRequestId())
                .stream()
                .map(it -> PurchaseRequisitionItemDto.builder()
                        .itemId(it.getItemId())
                        .purchaseRequisitionId(entity.getRequestId())
                        .productId(it.getProduct() != null ? it.getProduct().getProductId() : null)
                        .productName(it.getProduct() != null ? it.getProduct().getProductName() : null)
                        .sku(it.getProduct() != null ? it.getProduct().getSku() : null)
                        .quantity(it.getQuantity())
                        .estimatedPrice(it.getEstimatedPrice())
                        .remarks(it.getRemarks())
                        .createdAt(it.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
        dto.setItems(itemDtos);

        BigDecimal computedTotal = resolveTotalAmount(entity);
        BigDecimal computedTax = entity.getTaxAmount() != null && entity.getTaxAmount().compareTo(BigDecimal.ZERO) > 0
                ? entity.getTaxAmount()
                : computedTotal.multiply(BigDecimal.valueOf(0.18)).divide(BigDecimal.valueOf(1.18), 2, RoundingMode.HALF_UP);
        dto.setTaxAmount(computedTax);
        dto.setTotalAmount(computedTotal);
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
