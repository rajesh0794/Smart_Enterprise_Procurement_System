package com.eps.dto.supplier;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SupplierDto {

    private Long supplierId;
    private String supplierName;
    private String supplierCode;
    private String email;
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;
    private String phone;
    private String gstNumber;
    private String taxNumber;
    private String address;
    private String city;
    private String state;
    private String country;
    private String postalCode;
    private BigDecimal rating;
    private String status;
    private Boolean blacklisted;
    private String blacklistReason;
    private BigDecimal onTimeDeliveryPct;
    private BigDecimal rejectionRatePct;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
