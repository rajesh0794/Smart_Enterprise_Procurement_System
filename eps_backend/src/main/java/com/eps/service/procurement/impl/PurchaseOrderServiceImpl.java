package com.eps.service.procurement.impl;

import com.eps.dto.procurement.PurchaseOrderDto;
import com.eps.dto.procurement.PurchaseOrderItemDto;
import com.eps.dto.procurement.PurchaseOrderStatusRequest;
import com.eps.entity.catalog.Product;
import com.eps.entity.common.SystemConfig;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.entity.procurement.PurchaseOrderItem;
import com.eps.entity.procurement.PurchaseRequisition;
import com.eps.entity.procurement.PurchaseRequisitionItem;
import com.eps.entity.supplier.Supplier;
import com.eps.entity.supplier.VendorQuote;
import com.eps.exception.BusinessRuleException;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.common.SystemConfigRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.CartRepository;
import com.eps.repository.procurement.PurchaseOrderItemRepository;
import com.eps.repository.procurement.PurchaseOrderRepository;
import com.eps.repository.procurement.PurchaseRequisitionItemRepository;
import com.eps.repository.procurement.PurchaseRequisitionRepository;
import com.eps.repository.supplier.SupplierRepository;
import com.eps.repository.supplier.VendorQuoteRepository;
import com.eps.security.EpsPrincipal;
import com.eps.service.common.NotificationService;
import com.eps.service.common.OutboxService;
import com.eps.service.procurement.ApprovalEngineService;
import com.eps.service.procurement.PurchaseOrderService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class PurchaseOrderServiceImpl implements PurchaseOrderService {

    private static final Set<String> ALLOWED_STATUSES = Set.of(
            "DRAFT", "CREATED", "SUBMITTED", "APPROVED", "REJECTED", "CONFIRMED",
            "DISPATCHED", "PARTIALLY_RECEIVED", "RECEIVED", "DELIVERED");
    private static final Set<String> SUPPLIER_NOTIFY_STATUSES = Set.of("SUBMITTED", "APPROVED", "CONFIRMED");

    private final PurchaseOrderRepository repository;
    private final PurchaseOrderItemRepository itemRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final PurchaseRequisitionRepository purchaseRequisitionRepository;
    private final PurchaseRequisitionItemRepository requisitionItemRepository;
    private final VendorQuoteRepository vendorQuoteRepository;
    private final SystemConfigRepository systemConfigRepository;
    private final UserRepository userRepository;
    private final CartRepository cartRepository;
    private final NotificationService notificationService;
    private final ApprovalEngineService approvalEngineService;
    private final OutboxService outboxService;

    @Override
    public PurchaseOrderDto create(PurchaseOrderDto dto) {
        PurchaseOrder entity = new PurchaseOrder();
        applyDtoToEntity(dto, entity);
        if (entity.getPoNumber() == null || entity.getPoNumber().isBlank()) {
            entity.setPoNumber("PO-" + java.time.Year.now().getValue() + "-" + String.format("%04d", 91 + new Random().nextInt(800)));
        }
        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            calculateAndSetTotals(entity, dto.getItems());
        } else {
            if (entity.getTotalAmount() == null) entity.setTotalAmount(BigDecimal.ZERO);
            if (entity.getGrandTotal() == null) entity.setGrandTotal(BigDecimal.ZERO);
        }
        PurchaseOrder saved = repository.save(entity);
        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            saveLineItems(saved, dto.getItems());
        }
        return toDto(saved);
    }

    @Override
    public PurchaseOrderDto convertFromRequisition(Long requisitionId, Long supplierId, String paymentTerms, LocalDate expectedDeliveryDate) {
        return convertFromRequisition(requisitionId, supplierId, paymentTerms, expectedDeliveryDate, null);
    }

    @Override
    public PurchaseOrderDto convertFromRequisition(Long requisitionId, Long supplierId, String paymentTerms, LocalDate expectedDeliveryDate, BigDecimal unitPriceOverride) {
        PurchaseRequisition pr = purchaseRequisitionRepository.findById(requisitionId)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseRequisition not found with id: " + requisitionId));
        if (!"APPROVED".equalsIgnoreCase(pr.getStatus())
                && !("IN_REVIEW".equalsIgnoreCase(pr.getStatus()) && Objects.equals(pr.getCurrentStage(), 3))) {
            throw new BusinessRuleException("Requisition must be approved or awaiting final sign-off.");
        }
        if (repository.existsByPurchaseRequisition_RequestId(requisitionId)) {
            throw new BusinessRuleException("A purchase order already exists for this requisition.");
        }

        BigDecimal tier2Max = systemConfigRepository.findById("threshold.tier2.max")
                .map(SystemConfig::getConfigValue)
                .map(v -> { try { return new BigDecimal(v.trim()); } catch (Exception e) { return BigDecimal.valueOf(500000); } })
                .orElse(BigDecimal.valueOf(500000));
        BigDecimal prTotal = pr.getTotalAmount() != null ? pr.getTotalAmount() : BigDecimal.ZERO;
        boolean hasSecondQuote = (pr.getSecondQuotationKey() != null && !pr.getSecondQuotationKey().isBlank())
                || (pr.getSecondQuotationName() != null && !pr.getSecondQuotationName().isBlank());
        if (prTotal.compareTo(tier2Max) > 0 && !hasSecondQuote) {
            throw new BusinessRuleException("Requisitions over ₹5,00,000 require a second quotation before converting to PO.");
        }

        Supplier supplier = supplierRepository.findById(supplierId)
                .orElseThrow(() -> new EntityNotFoundException("Supplier not found with id: " + supplierId));
        if (Boolean.TRUE.equals(supplier.getBlacklisted())) {
            throw new BusinessRuleException("Cannot issue Purchase Order to a blacklisted supplier: " + supplier.getSupplierName());
        }

        pr.setStatus("APPROVED");
        pr.setSlaDueAt(null);
        purchaseRequisitionRepository.save(pr);

        List<PurchaseRequisitionItem> reqItems = requisitionItemRepository.findByPurchaseRequisition_RequestId(requisitionId);
        BigDecimal subtotal = BigDecimal.ZERO;
        List<PurchaseOrderItemDto> poItems = new ArrayList<>();
        for (PurchaseRequisitionItem ri : reqItems) {
            BigDecimal unitPrice = ri.getEstimatedPrice() != null ? ri.getEstimatedPrice() : BigDecimal.ZERO;
            if (unitPriceOverride != null && unitPriceOverride.compareTo(BigDecimal.ZERO) > 0) {
                unitPrice = unitPriceOverride;
            } else if (ri.getProduct() != null) {
                Optional<VendorQuote> quote = vendorQuoteRepository.findByProduct_ProductIdOrderByUnitPriceAsc(ri.getProduct().getProductId())
                        .stream()
                        .filter(vq -> Objects.equals(vq.getSupplier().getSupplierId(), supplierId))
                        .findFirst();
                if (quote.isPresent() && (ri.getEstimatedPrice() == null || ri.getEstimatedPrice().compareTo(BigDecimal.ZERO) <= 0)) {
                    unitPrice = quote.get().getUnitPrice();
                }
            }
            int qty = ri.getQuantity() != null ? ri.getQuantity() : 1;
            BigDecimal lineSub = unitPrice.multiply(BigDecimal.valueOf(qty));
            BigDecimal lineTax = lineSub.multiply(BigDecimal.valueOf(0.18)).setScale(2, RoundingMode.HALF_UP);
            subtotal = subtotal.add(lineSub);
            poItems.add(PurchaseOrderItemDto.builder()
                    .productId(ri.getProduct() != null ? ri.getProduct().getProductId() : null)
                    .quantity(qty)
                    .unitPrice(unitPrice)
                    .tax(lineTax)
                    .discount(BigDecimal.ZERO)
                    .subtotal(lineSub)
                    .build());
        }
        BigDecimal tax = subtotal.multiply(BigDecimal.valueOf(0.18)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal grand = subtotal.add(tax);

        String poNumber;
        do {
            poNumber = "PO-" + java.time.Year.now().getValue() + "-" + String.format("%04d", 91 + new Random().nextInt(800));
        } while (repository.findByPoNumber(poNumber).isPresent());

        PurchaseOrder po = PurchaseOrder.builder()
                .poNumber(poNumber)
                .supplier(supplier)
                .purchaseRequisition(pr)
                .requestedBy(pr.getRequestedBy())
                .orderDate(LocalDate.now())
                .expectedDeliveryDate(expectedDeliveryDate != null ? expectedDeliveryDate : LocalDate.now().plusDays(10))
                .totalAmount(subtotal)
                .taxAmount(tax)
                .discount(BigDecimal.ZERO)
                .grandTotal(grand)
                .paymentTerms(paymentTerms != null && !paymentTerms.isBlank() ? paymentTerms : "Net 30")
                .supplierResponseStatus("PENDING")
                .status("SUBMITTED")
                .build();
        PurchaseOrder saved = repository.save(po);
        if (!poItems.isEmpty()) {
            saveLineItems(saved, poItems);
        }

        if (saved.getRequestedBy() != null) {
            notificationService.createAndSendNotification(saved.getRequestedBy().getUserId(),
                    "Purchase Order Issued · " + saved.getPoNumber(),
                    "Requisition " + pr.getRequestNumber() + " converted to " + saved.getPoNumber()
                            + " with " + supplier.getSupplierName() + " (" + saved.getPaymentTerms() + ").",
                    "PURCHASE_ORDER", saved.getPoId());
        }
        try {
            notificationService.sendSupplierPurchaseOrderAlertAsync(supplier, saved);
        } catch (Exception ignored) {
        }
        outboxService.publish("PurchaseOrder", String.valueOf(saved.getPoId()),
                "po.created", "PO_CREATED",
                Map.of("poId", saved.getPoId(), "poNumber", saved.getPoNumber(),
                        "supplierId", supplier.getSupplierId(), "requestNumber", pr.getRequestNumber(),
                        "requestedById", saved.getRequestedBy() != null ? saved.getRequestedBy().getUserId() : 0L));

        return toDto(saved);
    }

    @Override
    public PurchaseOrderDto recordSupplierResponse(Long poId, String action, LocalDate proposedDeliveryDate, String note) {
        PurchaseOrder entity = repository.findById(poId)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with id: " + poId));

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof EpsPrincipal principal
                && "SUPPLIER".equalsIgnoreCase(principal.role()) && principal.userId() != null) {
            if (entity.getSupplier() == null || !Objects.equals(entity.getSupplier().getSupplierId(), principal.userId())) {
                throw new BusinessRuleException("Access denied: you may only respond to purchase orders addressed to your supplier account.");
            }
        }

        requireEditable(entity);
        String normalized = action == null ? "" : action.trim().toUpperCase(Locale.ROOT);
        switch (normalized) {
            case "ACCEPT", "ACCEPTED" -> {
                entity.setSupplierResponseStatus("ACCEPTED");
                if ("SUBMITTED".equalsIgnoreCase(entity.getStatus()) || "CREATED".equalsIgnoreCase(entity.getStatus())) {
                    entity.setStatus("CONFIRMED");
                }
            }
            case "REJECT", "REJECTED" -> {
                entity.setSupplierResponseStatus("REJECTED");
                entity.setStatus("REJECTED");
            }
            case "PROPOSE_DATE", "DATE_PROPOSED" -> {
                if (proposedDeliveryDate == null) {
                    throw new BusinessRuleException("Proposed delivery date is required.");
                }
                entity.setSupplierResponseStatus("DATE_PROPOSED");
                entity.setProposedDeliveryDate(proposedDeliveryDate);
                entity.setExpectedDeliveryDate(proposedDeliveryDate);
            }
            default -> throw new BusinessRuleException("Supplier action must be ACCEPT, REJECT, or PROPOSE_DATE.");
        }
        if (note != null && !note.isBlank()) {
            entity.setSupplierResponseNote(note.trim());
        }

        PurchaseOrder saved = repository.save(entity);
        if (saved.getRequestedBy() != null) {
            notificationService.createAndSendNotification(saved.getRequestedBy().getUserId(),
                    "Supplier Update · " + saved.getPoNumber(),
                    saved.getSupplier().getSupplierName() + " responded " + saved.getSupplierResponseStatus()
                            + (saved.getProposedDeliveryDate() != null ? " (ETA " + saved.getProposedDeliveryDate() + ")" : "") + ".",
                    "PURCHASE_ORDER", saved.getPoId());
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
        PurchaseOrder po = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with id: " + id));
        enforceSupplierOwnershipIfApplicable(po);
        return toDto(po);
    }

    @Override
    @Transactional(readOnly = true)
    public PurchaseOrderDto getByPoNumber(String poNumber) {
        PurchaseOrder po = repository.findByPoNumber(poNumber)
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with poNumber: " + poNumber));
        enforceSupplierOwnershipIfApplicable(po);
        return toDto(po);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PurchaseOrderDto> getAll() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof EpsPrincipal principal
                && "SUPPLIER".equalsIgnoreCase(principal.role()) && principal.userId() != null) {
            return repository.findAll().stream()
                    .filter(po -> po.getSupplier() != null && Objects.equals(po.getSupplier().getSupplierId(), principal.userId()))
                    .map(this::toDto)
                    .collect(Collectors.toList());
        }
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void enforceSupplierOwnershipIfApplicable(PurchaseOrder po) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof EpsPrincipal principal
                && "SUPPLIER".equalsIgnoreCase(principal.role()) && principal.userId() != null) {
            if (po.getSupplier() == null || !Objects.equals(po.getSupplier().getSupplierId(), principal.userId())) {
                throw new BusinessRuleException("Access denied: you may only view purchase orders addressed to your supplier account.");
            }
        }
    }

    private PurchaseOrderDto saveStatus(PurchaseOrder entity, String status) {
        requireEditable(entity);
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
                            + " | Expected delivery: " + saved.getExpectedDeliveryDate()
                            + " | Grand total: " + saved.getGrandTotal() + ".",
                    "PURCHASE_ORDER", saved.getPoId());
        }
        if (SUPPLIER_NOTIFY_STATUSES.contains(normalizedStatus) && saved.getSupplier() != null) {
            try {
                notificationService.sendSupplierPurchaseOrderAlertAsync(saved.getSupplier(), saved);
            } catch (Exception ignored) {
            }
        }
        return toDto(saved);
    }

    private void requireEditable(PurchaseOrder order) {
        if ("PAID".equalsIgnoreCase(order.getStatus()) || "PAYMENT_PENDING".equalsIgnoreCase(order.getStatus())) {
            throw new BusinessRuleException("Cannot modify an order during or after payment.");
        }
    }

    private void applyDtoToEntity(PurchaseOrderDto dto, PurchaseOrder entity) {
        requireEditable(entity);
        if (dto.getStatus() != null && !ALLOWED_STATUSES.contains(dto.getStatus().toUpperCase(Locale.ROOT))) {
            throw new BusinessRuleException("Invalid purchase order status.");
        }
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
        if (dto.getStatus() != null) entity.setStatus(dto.getStatus().toUpperCase(Locale.ROOT));
        if (dto.getPaymentTerms() != null) entity.setPaymentTerms(dto.getPaymentTerms());
        if (dto.getSupplierResponseStatus() != null) entity.setSupplierResponseStatus(dto.getSupplierResponseStatus());
        if (dto.getProposedDeliveryDate() != null) entity.setProposedDeliveryDate(dto.getProposedDeliveryDate());
        if (dto.getSupplierResponseNote() != null) entity.setSupplierResponseNote(dto.getSupplierResponseNote());
    }

    private void calculateAndSetTotals(PurchaseOrder entity, List<PurchaseOrderItemDto> items) {
        BigDecimal totalAmount = BigDecimal.ZERO;
        BigDecimal totalTax = BigDecimal.ZERO;
        BigDecimal totalDiscount = BigDecimal.ZERO;
        for (PurchaseOrderItemDto item : items) {
            if (item.getQuantity() != null && item.getUnitPrice() != null) {
                BigDecimal lineTotal = item.getUnitPrice().multiply(new BigDecimal(item.getQuantity()));
                totalAmount = totalAmount.add(lineTotal);
                if (item.getTax() != null) totalTax = totalTax.add(item.getTax());
                if (item.getDiscount() != null) totalDiscount = totalDiscount.add(item.getDiscount());
            }
        }
        entity.setTotalAmount(totalAmount);
        entity.setTaxAmount(totalTax);
        entity.setDiscount(totalDiscount);
        entity.setGrandTotal(totalAmount.add(totalTax).subtract(totalDiscount));
    }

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
            item.setSubtotal(itemDto.getUnitPrice().multiply(new BigDecimal(itemDto.getQuantity())));
            itemRepository.save(item);
        }
    }

    private PurchaseOrderDto toDto(PurchaseOrder entity) {
        PurchaseOrderDto dto = new PurchaseOrderDto();
        dto.setPoId(entity.getPoId());
        dto.setPoNumber(entity.getPoNumber());
        dto.setSupplierId(entity.getSupplier() != null ? entity.getSupplier().getSupplierId() : null);
        dto.setSupplierName(entity.getSupplier() != null ? entity.getSupplier().getSupplierName() : null);
        dto.setPurchaseRequisitionId(entity.getPurchaseRequisition() != null ? entity.getPurchaseRequisition().getRequestId() : null);
        dto.setRequestNumber(entity.getPurchaseRequisition() != null ? entity.getPurchaseRequisition().getRequestNumber() : null);
        dto.setRequestedById(entity.getRequestedBy() != null ? entity.getRequestedBy().getUserId() : null);
        dto.setCartId(entity.getCart() != null ? entity.getCart().getCartId() : null);
        dto.setOrderDate(entity.getOrderDate());
        dto.setExpectedDeliveryDate(entity.getExpectedDeliveryDate());
        dto.setTotalAmount(entity.getTotalAmount());
        dto.setTaxAmount(entity.getTaxAmount());
        dto.setDiscount(entity.getDiscount());
        dto.setGrandTotal(entity.getGrandTotal());
        dto.setStatus(entity.getStatus());
        dto.setPaymentTerms(entity.getPaymentTerms());
        dto.setSupplierResponseStatus(entity.getSupplierResponseStatus());
        dto.setProposedDeliveryDate(entity.getProposedDeliveryDate());
        dto.setSupplierResponseNote(entity.getSupplierResponseNote());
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
