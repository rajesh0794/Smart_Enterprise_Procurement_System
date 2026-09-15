package com.eps.dto.common;

import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AttachmentDto {

    private Long attachmentId;
    private String referenceType;
    private Long referenceId;
    private String fileName;
    private String filePath;
    private Long uploadedById;
    private LocalDateTime uploadedAt;
}
