package com.eps.service.procurement.impl;

import com.eps.dto.procurement.PurchaseOrderItemDto;
import com.eps.entity.catalog.Product;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.entity.procurement.PurchaseOrderItem;
import com.eps.repository.procurement.PurchaseOrderItemRepository;
import com.eps.service.catalog.PricingService;
import com.eps.service.procurement.PurchaseOrderItemService;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.procurement.PurchaseOrderRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class PurchaseOrderItemServiceImpl implements PurchaseOrderItemService {

    private final PurchaseOrderItemRepository repository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final ProductRepository productRepository;
    private final PricingService pricingService;

    @Override
    public PurchaseOrderItemDto create(PurchaseOrderItemDto dto) {
        PurchaseOrderItem entity = new PurchaseOrderItem();
        applyDtoToEntity(dto, entity);
        PurchaseOrderItem saved = repository.save(entity);
        recalculatePurchaseOrderTotal(saved.getPurchaseOrder().getPoId());
        return toDto(saved);
    }

    @Override
    public PurchaseOrderItemDto update(Long id, PurchaseOrderItemDto dto) {
        PurchaseOrderItem entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrderItem not found with id: " + id));
        applyDtoToEntity(dto, entity);
        PurchaseOrderItem saved = repository.save(entity);
        recalculatePurchaseOrderTotal(saved.getPurchaseOrder().getPoId());
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PurchaseOrderItemDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrderItem not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PurchaseOrderItemDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        PurchaseOrderItem entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrderItem not found with id: " + id));
        Long poId = entity.getPurchaseOrder() != null ? entity.getPurchaseOrder().getPoId() : null;
        repository.deleteById(id);
        if (poId != null) {
            recalculatePurchaseOrderTotal(poId);
        }
    }

    /**
     * Sums every item's subtotal for the given Purchase Order and writes the
     * result back onto the PurchaseOrder header (totalAmount + grandTotal),
     * so the order total always reflects the current, quantity-adjusted
     * line-item prices instead of a client-supplied figure.
     */
    private void recalculatePurchaseOrderTotal(Long poId) {
        PurchaseOrder po = purchaseOrderRepository.findById(poId)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with id: " + poId));

        List<PurchaseOrderItem> items = repository.findByPurchaseOrder_PoId(poId);

        BigDecimal totalAmount = items.stream()
                .map(PurchaseOrderItem::getSubtotal)
                .filter(java.util.Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal taxAmount = items.stream()
                .map(PurchaseOrderItem::getTax)
                .filter(java.util.Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal discountAmount = items.stream()
                .map(PurchaseOrderItem::getDiscount)
                .filter(java.util.Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        po.setTotalAmount(totalAmount);
        po.setTaxAmount(taxAmount);
        po.setDiscount(discountAmount);
        po.setGrandTotal(totalAmount.setScale(2, RoundingMode.HALF_UP));

        purchaseOrderRepository.save(po);
    }

    private void applyDtoToEntity(PurchaseOrderItemDto dto, PurchaseOrderItem entity) {
        entity.setPoItemId(dto.getPoItemId());
        if (dto.getPurchaseOrderId() != null) {
            entity.setPurchaseOrder(purchaseOrderRepository.findById(dto.getPurchaseOrderId())
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with id: " + dto.getPurchaseOrderId())));
        }
        Product product = null;
        if (dto.getProductId() != null) {
            product = productRepository.findById(dto.getProductId())
                .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + dto.getProductId()));
            entity.setProduct(product);
        }
        entity.setQuantity(dto.getQuantity());
        entity.setTax(dto.getTax());
        entity.setDiscount(dto.getDiscount());

        // Unit price and subtotal are always derived server-side from the product's
        // base price and the requested quantity (higher quantity -> higher unit price),
        // rather than trusting whatever price the client sent.
        if (product != null && dto.getQuantity() != null) {
            BigDecimal adjustedUnitPrice = pricingService.calculateQuantityAdjustedPrice(product.getPrice(), dto.getQuantity());
            entity.setUnitPrice(adjustedUnitPrice);
            entity.setSubtotal(pricingService.calculateSubtotal(adjustedUnitPrice, dto.getQuantity(), dto.getTax(), dto.getDiscount()));
        } else {
            entity.setUnitPrice(dto.getUnitPrice());
            entity.setSubtotal(dto.getSubtotal());
        }
    }

    private PurchaseOrderItemDto toDto(PurchaseOrderItem entity) {
        PurchaseOrderItemDto dto = new PurchaseOrderItemDto();
        dto.setPoItemId(entity.getPoItemId());
        dto.setPurchaseOrderId(entity.getPurchaseOrder() != null ? entity.getPurchaseOrder().getPoId() : null);
        dto.setProductId(entity.getProduct() != null ? entity.getProduct().getProductId() : null);
        dto.setQuantity(entity.getQuantity());
        dto.setUnitPrice(entity.getUnitPrice());
        dto.setTax(entity.getTax());
        dto.setDiscount(entity.getDiscount());
        dto.setSubtotal(entity.getSubtotal());
        return dto;
    }
}
