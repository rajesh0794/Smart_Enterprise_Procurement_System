package com.eps.repository.catalog;

import com.eps.entity.catalog.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import java.util.List;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {
    @EntityGraph(attributePaths = {"category", "supplier"})
    List<Product> findTop4ByVerifiedTrueAndStatusIgnoreCaseOrderByProductId(String status);

    Optional<Product> findBySku(String sku);
    Optional<Product> findBySkuIgnoreCase(String sku);
    boolean existsBySku(String sku);
    long countByCategory_CategoryId(Long categoryId);
}
