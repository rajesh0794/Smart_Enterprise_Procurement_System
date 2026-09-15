package com.eps.service.common.impl;

import com.eps.dto.common.AttachmentDto;
import com.eps.entity.common.Attachment;
import com.eps.repository.common.AttachmentRepository;
import com.eps.service.common.AttachmentService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;
import com.eps.repository.organization.UserRepository;
@Service
@RequiredArgsConstructor
@Transactional
public class AttachmentServiceImpl implements AttachmentService {

    private final AttachmentRepository repository;

    private final UserRepository uploadedByRepository;

    @Override
    public AttachmentDto create(AttachmentDto dto) {
        Attachment entity = new Attachment();
        applyDtoToEntity(dto, entity);
        Attachment saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public AttachmentDto update(Long id, AttachmentDto dto) {
        Attachment entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Attachment not found with id: " + id));
        applyDtoToEntity(dto, entity);
        Attachment saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public AttachmentDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("Attachment not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<AttachmentDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(AttachmentDto dto, Attachment entity) {
        entity.setAttachmentId(dto.getAttachmentId());
        entity.setReferenceType(dto.getReferenceType() != null ? Attachment.AttachmentRefType.valueOf(dto.getReferenceType()) : null);
        entity.setReferenceId(dto.getReferenceId());
        entity.setFileName(dto.getFileName());
        entity.setFilePath(dto.getFilePath());
        if (dto.getUploadedById() != null) {
            entity.setUploadedBy(uploadedByRepository.findById(dto.getUploadedById())
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + dto.getUploadedById())));
        }
        entity.setUploadedAt(dto.getUploadedAt());
    }

    private AttachmentDto toDto(Attachment entity) {
        AttachmentDto dto = new AttachmentDto();
        dto.setAttachmentId(entity.getAttachmentId());
        dto.setReferenceType(entity.getReferenceType() != null ? entity.getReferenceType().name() : null);
        dto.setReferenceId(entity.getReferenceId());
        dto.setFileName(entity.getFileName());
        dto.setFilePath(entity.getFilePath());
        dto.setUploadedById(entity.getUploadedBy() != null ? entity.getUploadedBy().getUserId() : null);
        dto.setUploadedAt(entity.getUploadedAt());
        return dto;
    }

}
