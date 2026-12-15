package com.eps.dto.supplier;

import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SupplierContactDto {

    private Long contactId;
    private Long supplierId;
    private String contactName;
    private String designation;
    private String email;
    private String phone;
    private String mobile;
    private Boolean isPrimary;
    private LocalDateTime createdAt;
}
