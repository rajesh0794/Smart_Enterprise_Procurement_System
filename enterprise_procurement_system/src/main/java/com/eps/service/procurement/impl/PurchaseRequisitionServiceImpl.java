package com.eps.service.procurement.impl;

import com.eps.dto.procurement.PurchaseRequisitionDto;
import com.eps.dto.procurement.PurchaseRequisitionStatusRequest;
import com.eps.entity.procurement.ApprovalHistory;
import com.eps.entity.procurement.PurchaseRequisition;
import com.eps.repository.organization.DepartmentRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.ApprovalHistoryRepository;
import com.eps.repository.procurement.PurchaseRequisitionRepository;
import com.eps.service.procurement.PurchaseRequisitionService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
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
                        throw new IllegalArgumentException("Status must be APPROVED or REJECTED.");
                }
                if (request.getApprovedById() == null) {
                        throw new IllegalArgumentException("Approver is required.");
                }

                PurchaseRequisition entity = repository.findById(id)
                                .orElseThrow(() -> new EntityNotFoundException("PurchaseRequisition not found with id: " + id));
                entity.setStatus(request.getStatus().toUpperCase());
                approvalHistoryRepository.save(ApprovalHistory.builder()
                                .purchaseRequisition(entity)
                                .approvedBy(requestedByRepository.findById(request.getApprovedById())
                                                .orElseThrow(() -> new EntityNotFoundException("Approver not found with id: " + request.getApprovedById())))
                                .approvalLevel(1)
                                .status(ApprovalHistory.ApprovalStatus.valueOf(request.getStatus().toUpperCase()))
                                .comments(request.getComments())
                                .build());
                return toDto(repository.save(entity));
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
