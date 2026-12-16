package com.eps.repository.supplier;

import com.eps.entity.supplier.Supplier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SupplierRepository extends JpaRepository<Supplier, Long> {

	Optional<Supplier> findByEmailIgnoreCase(String email);
	Optional<Supplier> findBySupplierNameIgnoreCase(String supplierName);
}
