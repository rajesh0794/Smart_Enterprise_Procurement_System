package com.eps.repository.supplier;

import com.eps.entity.supplier.VendorQuote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VendorQuoteRepository extends JpaRepository<VendorQuote, Long> {
    List<VendorQuote> findByProduct_ProductIdOrderByUnitPriceAsc(Long productId);
}
