package com.eps.service.common;

import com.eps.dto.common.AttachmentDto;

import java.util.List;

public interface AttachmentService {

    AttachmentDto create(AttachmentDto dto);

    AttachmentDto update(Long id, AttachmentDto dto);

    AttachmentDto getById(Long id);

    List<AttachmentDto> getAll();

    void delete(Long id);
}
