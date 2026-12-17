package com.eps.repository.finance;

import com.eps.entity.finance.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InvoiceRepository extends JpaRepository<Invoice, Long> {

    List<Invoice> findByPurchaseOrder_PoId(Long poId);

    @Query("SELECT i FROM Invoice i WHERE i.purchaseOrder.requestedBy.userId = :userId")
    List<Invoice> findByRequestedByUserId(@Param("userId") Long userId);
}
