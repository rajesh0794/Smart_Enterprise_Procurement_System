package com.eps.service.procurement.impl;

import com.eps.dto.procurement.PurchaseOrderDto;
import com.eps.dto.procurement.PurchaseOrderItemDto;
import com.eps.dto.procurement.PurchaseOrderStatusRequest;
import com.eps.entity.catalog.Product;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.entity.procurement.PurchaseOrderItem;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.procurement.PurchaseOrderItemRepository;
import com.eps.repository.procurement.PurchaseOrderRepository;
import com.eps.service.procurement.ApprovalEngineService;
import com.eps.service.procurement.PurchaseOrderService;
import com.eps.repository.procurement.PurchaseRequisitionRepository;
import com.eps.repository.supplier.SupplierRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.CartRepository;
import com.eps.service.common.NotificationService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class PurchaseOrderServiceImpl implements PurchaseOrderService {

    private static final Set<String> ALLOWED_STATUSES = Set.of(
            "DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "CONFIRMED", "PAID");
    private static final Set<String> SUPPLIER_NOTIFY_STATUSES = Set.of("APPROVED", "CONFIRMED", "PAID");

    private final PurchaseOrderRepository repository;
    private final PurchaseOrderItemRepository itemRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final PurchaseRequisitionRepository purchaseRequisitionRepository;
    private final UserRepository userRepository;
    private final CartRepository cartRepository;
    private final NotificationService notificationService;
    private final ApprovalEngineService approvalEngineService;

    @Override
    public PurchaseOrderDto create(PurchaseOrderDto dto) {
        PurchaseOrder entity = new PurchaseOrder();
        applyDtoToEntity(dto, entity);
        
        // Calculate totals from items if provided
        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            calculateAndSetTotals(entity, dto.getItems());
        } else {
            // Use provided totals or default to BigDecimal.ZERO
            if (entity.getTotalAmount() == null) {
                entity.setTotalAmount(BigDecimal.ZERO);
            }
            if (entity.getGrandTotal() == null) {
                entity.setGrandTotal(BigDecimal.ZERO);
            }
        }
        
        PurchaseOrder saved = repository.save(entity);
        
        // Save line items if provided
        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            saveLineItems(saved, dto.getItems());
        }
        
        return toDto(saved);
    }

    @Override
    public PurchaseOrderDto update(Long id, PurchaseOrderDto dto) {
        PurchaseOrder entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with id: " + id));
        applyDtoToEntity(dto, entity);
        PurchaseOrder saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    public PurchaseOrderDto updateStatus(Long id, String status) {
        if (status == null || !ALLOWED_STATUSES.contains(status.toUpperCase())) {
            throw new IllegalArgumentException("Status must be one of: " + ALLOWED_STATUSES);
        }
        PurchaseOrder entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with id: " + id));
        return saveStatus(entity, status);
    }

    @Override
    public PurchaseOrderDto updateOrderStatusAndNotifySupplier(Long id, PurchaseOrderStatusRequest statusRequest) {
        if (statusRequest == null || statusRequest.getStatus() == null) {
            throw new IllegalArgumentException("Status is required.");
        }
        return updateStatus(id, statusRequest.getStatus());
    }

    @Override
    public PurchaseOrderDto updateStatusByPoNumber(String poNumber, String status) {
        PurchaseOrder entity = repository.findByPoNumber(poNumber)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with poNumber: " + poNumber));
        return saveStatus(entity, status);
    }

    @Override
    @Transactional(readOnly = true)
    public PurchaseOrderDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public PurchaseOrderDto getByPoNumber(String poNumber) {
        return repository.findByPoNumber(poNumber)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with poNumber: " + poNumber));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PurchaseOrderDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private PurchaseOrderDto saveStatus(PurchaseOrder entity, String status) {
        String normalizedStatus = status == null ? null : status.toUpperCase();
        if (normalizedStatus == null || !ALLOWED_STATUSES.contains(normalizedStatus)) {
            throw new IllegalArgumentException("Status must be one of: " + ALLOWED_STATUSES);
        }

        if ("APPROVED".equals(normalizedStatus) || "CONFIRMED".equals(normalizedStatus)) {
            approvalEngineService.validateApprovalThreshold(entity);
        }

        entity.setStatus(normalizedStatus);
        PurchaseOrder saved = repository.save(entity);
        if (saved.getRequestedBy() != null) {
            notificationService.createAndSendNotification(saved.getRequestedBy().getUserId(),
                    "Purchase order " + saved.getPoNumber() + " is " + normalizedStatus,
                    "Purchase order: " + saved.getPoNumber()
                            + " | Status: " + normalizedStatus
                            + " | Order date: " + saved.getOrderDate()
                            + " | Expected delivery: " + saved.getExpectedDeliveryDate()
                            + " | Grand total: " + saved.getGrandTotal() + ".",
                    "PURCHASE_ORDER", saved.getPoId());
        }
        if (SUPPLIER_NOTIFY_STATUSES.contains(normalizedStatus) && saved.getSupplier() != null) {
            notificationService.sendSupplierPurchaseOrderAlertAsync(saved.getSupplier(), saved);
        }
        return toDto(saved);
    }

    private void applyDtoToEntity(PurchaseOrderDto dto, PurchaseOrder entity) {
        entity.setPoId(dto.getPoId());
        entity.setPoNumber(dto.getPoNumber());
        if (dto.getSupplierId() != null) {
            entity.setSupplier(supplierRepository.findById(dto.getSupplierId())
                .orElseThrow(() -> new EntityNotFoundException("Supplier not found with id: " + dto.getSupplierId())));
        }
        if (dto.getPurchaseRequisitionId() != null) {
            entity.setPurchaseRequisition(purchaseRequisitionRepository.findById(dto.getPurchaseRequisitionId())
                .orElseThrow(() -> new EntityNotFoundException("PurchaseRequisition not found with id: " + dto.getPurchaseRequisitionId())));
        }
        if (dto.getRequestedById() != null) {
            entity.setRequestedBy(userRepository.findById(dto.getRequestedById())
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + dto.getRequestedById())));
        }
        if (dto.getCartId() != null) {
            entity.setCart(cartRepository.findById(dto.getCartId())
                .orElseThrow(() -> new EntityNotFoundException("Cart not found with id: " + dto.getCartId())));
        }
        entity.setOrderDate(dto.getOrderDate());
        entity.setExpectedDeliveryDate(dto.getExpectedDeliveryDate());
        entity.setTotalAmount(dto.getTotalAmount());
        entity.setTaxAmount(dto.getTaxAmount());
        entity.setDiscount(dto.getDiscount());
        entity.setGrandTotal(dto.getGrandTotal());
        entity.setStatus(dto.getStatus());
    entity.setCreatedAt(dto.getCreatedAt());
        entity.setUpdatedAt(dto.getUpdatedAt());
    }

   /**
    * Calculate total_amount and grand_total from line items
    */
   private void calculateAndSetTotals(PurchaseOrder entity, List<PurchaseOrderItemDto> items) {
       BigDecimal totalAmount = BigDecimal.ZERO;
       BigDecimal totalTax = BigDecimal.ZERO;
       BigDecimal totalDiscount = BigDecimal.ZERO;
        
       for (PurchaseOrderItemDto item : items) {
           if (item.getQuantity() != null && item.getUnitPrice() != null) {
               BigDecimal lineTotal = item.getUnitPrice()
                   .multiply(new BigDecimal(item.getQuantity()));
               totalAmount = totalAmount.add(lineTotal);
                
               if (item.getTax() != null) {
                   totalTax = totalTax.add(item.getTax());
               }
               if (item.getDiscount() != null) {
                   totalDiscount = totalDiscount.add(item.getDiscount());
               }
           }
       }
        
       entity.setTotalAmount(totalAmount);
       entity.setTaxAmount(totalTax.compareTo(BigDecimal.ZERO) == 0 ? BigDecimal.ZERO : totalTax);
       entity.setDiscount(totalDiscount.compareTo(BigDecimal.ZERO) == 0 ? BigDecimal.ZERO : totalDiscount);
        
       // Grand Total = Total Amount + Tax - Discount
       BigDecimal grandTotal = totalAmount
           .add(entity.getTaxAmount())
           .subtract(entity.getDiscount());
       entity.setGrandTotal(grandTotal);
   }

   /**
    * Save purchase order line items
    */
   private void saveLineItems(PurchaseOrder purchaseOrder, List<PurchaseOrderItemDto> items) {
       for (PurchaseOrderItemDto itemDto : items) {
           PurchaseOrderItem item = new PurchaseOrderItem();
           item.setPurchaseOrder(purchaseOrder);
            
           if (itemDto.getProductId() != null) {
               Product product = productRepository.findById(itemDto.getProductId())
                   .orElseThrow(() -> new EntityNotFoundException("Product not found with id: " + itemDto.getProductId()));
               item.setProduct(product);
           }
            
           item.setQuantity(itemDto.getQuantity());
           item.setUnitPrice(itemDto.getUnitPrice());
           item.setTax(itemDto.getTax() != null ? itemDto.getTax() : BigDecimal.ZERO);
           item.setDiscount(itemDto.getDiscount() != null ? itemDto.getDiscount() : BigDecimal.ZERO);
            
           // Calculate subtotal = quantity * unitPrice
           BigDecimal subtotal = itemDto.getUnitPrice()
               .multiply(new BigDecimal(itemDto.getQuantity()));
           item.setSubtotal(subtotal);
            
           itemRepository.save(item);
       }
   }

   private PurchaseOrderDto toDto(PurchaseOrder entity) {
       PurchaseOrderDto dto = new PurchaseOrderDto();
       dto.setPoId(entity.getPoId());
       dto.setPoNumber(entity.getPoNumber());
       dto.setSupplierId(entity.getSupplier() != null ? entity.getSupplier().getSupplierId() : null);
       dto.setPurchaseRequisitionId(entity.getPurchaseRequisition() != null ? entity.getPurchaseRequisition().getRequestId() : null);
       dto.setRequestedById(entity.getRequestedBy() != null ? entity.getRequestedBy().getUserId() : null);
       dto.setCartId(entity.getCart() != null ? entity.getCart().getCartId() : null);
       dto.setOrderDate(entity.getOrderDate());
       dto.setExpectedDeliveryDate(entity.getExpectedDeliveryDate());
       dto.setTotalAmount(entity.getTotalAmount());
       dto.setTaxAmount(entity.getTaxAmount());
       dto.setDiscount(entity.getDiscount());
       dto.setGrandTotal(entity.getGrandTotal());
       dto.setStatus(entity.getStatus());
       dto.setCreatedAt(entity.getCreatedAt());
       dto.setUpdatedAt(entity.getUpdatedAt());
       dto.setItems(itemRepository.findByPurchaseOrder_PoId(entity.getPoId()).stream()
               .map(item -> PurchaseOrderItemDto.builder()
                       .poItemId(item.getPoItemId())
                       .purchaseOrderId(entity.getPoId())
                       .productId(item.getProduct() != null ? item.getProduct().getProductId() : null)
                       .productName(item.getProduct() != null ? item.getProduct().getProductName() : null)
                       .quantity(item.getQuantity())
                       .unitPrice(item.getUnitPrice())
                       .tax(item.getTax())
                       .discount(item.getDiscount())
                       .subtotal(item.getSubtotal())
                       .build())
               .collect(Collectors.toList()));
       return dto;
   }
}
