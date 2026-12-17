package com.eps.repository.procurement;

import com.eps.entity.procurement.GoodsReceiptNote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GoodsReceiptNoteRepository extends JpaRepository<GoodsReceiptNote, Long> {
    List<GoodsReceiptNote> findByPurchaseOrder_PoIdIn(List<Long> ids);
    List<GoodsReceiptNote> findByPurchaseOrder_PoId(Long poId);
}
