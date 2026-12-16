package com.eps.entity.procurement;

import com.eps.entity.organization.User;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "goods_receipt")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GoodsReceiptNote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "grn_id")
    private Long grnId;

    @Column(name = "grn_number", nullable = false, unique = true, length = 30)
    private String grnNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "po_id", nullable = false)
    private PurchaseOrder purchaseOrder;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "received_by", nullable = false)
    private User receivedBy;

    @Column(name = "received_date", nullable = false)
    private LocalDate receivedDate;

    @Column(length = 500)
    private String remarks;

    @Column(length = 20, nullable = false)
    @Builder.Default
    private String status = "RECEIVED";

    @Column(name = "ordered_quantity")
    @Builder.Default
    private Integer orderedQuantity = 0;

    @Column(name = "received_quantity")
    @Builder.Default
    private Integer receivedQuantity = 0;

    @Column(name = "damaged_quantity")
    @Builder.Default
    private Integer damagedQuantity = 0;

    @Column(name = "photo_key", length = 255)
    private String photoKey;

    @PrePersist
    protected void onCreate() {
        if (this.receivedDate == null) this.receivedDate = LocalDate.now();
    }
}
