package com.eps.service.procurement.impl;

import com.eps.dto.procurement.ApprovalHistoryDto;
import com.eps.entity.procurement.ApprovalHistory;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.ApprovalHistoryRepository;
import com.eps.repository.procurement.PurchaseRequisitionRepository;
import com.eps.service.procurement.ApprovalHistoryService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ApprovalHistoryServiceImpl implements ApprovalHistoryService {

    private final ApprovalHistoryRepository repository;

    private final PurchaseRequisitionRepository purchaseRequisitionRepository;

    private final UserRepository approvedByRepository;

    @Override
    public ApprovalHistoryDto create(ApprovalHistoryDto dto) {

        ApprovalHistory entity = new ApprovalHistory();

        applyDtoToEntity(dto, entity);

        ApprovalHistory saved = repository.save(entity);

        return toDto(saved);
    }

    @Override
    public ApprovalHistoryDto update(Long id, ApprovalHistoryDto dto) {

        ApprovalHistory entity = repository.findById(id)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "ApprovalHistory not found with id: " + id));

        applyDtoToEntity(dto, entity);

        ApprovalHistory saved = repository.save(entity);

        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public ApprovalHistoryDto getById(Long id) {

        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "ApprovalHistory not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ApprovalHistoryDto> getAll() {

        return repository.findAll()
                .stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(
            ApprovalHistoryDto dto,
            ApprovalHistory entity) {

        entity.setApprovalHistoryId(dto.getApprovalHistoryId());

        if (dto.getPurchaseRequisitionId() != null) {

            entity.setPurchaseRequisition(
                    purchaseRequisitionRepository.findById(dto.getPurchaseRequisitionId())
                            .orElseThrow(() ->
                                    new EntityNotFoundException(
                                            "PurchaseRequisition not found with id: "
                                                    + dto.getPurchaseRequisitionId()))
            );
        }

        if (dto.getApprovedById() != null) {

            entity.setApprovedBy(
                    approvedByRepository.findById(dto.getApprovedById())
                            .orElseThrow(() ->
                                    new EntityNotFoundException(
                                            "User not found with id: "
                                                    + dto.getApprovedById()))
            );
        }

        entity.setApprovalLevel(dto.getApprovalLevel());

        entity.setStatus(
                dto.getStatus() != null
                        ? ApprovalHistory.ApprovalStatus.valueOf(dto.getStatus())
                        : null);

        entity.setComments(dto.getComments());

        entity.setApprovedAt(dto.getApprovedAt());
    }

    private ApprovalHistoryDto toDto(ApprovalHistory entity) {

        ApprovalHistoryDto dto = new ApprovalHistoryDto();

        dto.setApprovalHistoryId(entity.getApprovalHistoryId());

        dto.setPurchaseRequisitionId(
                entity.getPurchaseRequisition() != null
                        ? entity.getPurchaseRequisition().getRequestId()
                        : null);

        dto.setApprovedById(
                entity.getApprovedBy() != null
                        ? entity.getApprovedBy().getUserId()
                        : null);

        dto.setApprovalLevel(entity.getApprovalLevel());

        dto.setStatus(
                entity.getStatus() != null
                        ? entity.getStatus().name()
                        : null);

        dto.setComments(entity.getComments());

        dto.setApprovedAt(entity.getApprovedAt());

        return dto;
    }
}