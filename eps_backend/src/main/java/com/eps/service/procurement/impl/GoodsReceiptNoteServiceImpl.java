package com.eps.service.procurement.impl;

import com.eps.dto.procurement.GoodsReceiptNoteDto;
import com.eps.entity.organization.User;
import com.eps.entity.procurement.GoodsReceiptItem;
import com.eps.entity.procurement.GoodsReceiptNote;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.entity.procurement.PurchaseOrderItem;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.GoodsReceiptItemRepository;
import com.eps.repository.procurement.GoodsReceiptNoteRepository;
import com.eps.repository.procurement.PurchaseOrderItemRepository;
import com.eps.repository.procurement.PurchaseOrderRepository;
import com.eps.security.EpsPrincipal;
import com.eps.service.common.NotificationService;
import com.eps.service.common.OutboxService;
import com.eps.service.procurement.GoodsReceiptNoteService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class GoodsReceiptNoteServiceImpl implements GoodsReceiptNoteService {

    private final GoodsReceiptNoteRepository repository;
    private final GoodsReceiptItemRepository grnItemRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final PurchaseOrderItemRepository purchaseOrderItemRepository;
    private final UserRepository receivedByRepository;
    private final NotificationService notificationService;
    private final OutboxService outboxService;

    @Override
    public GoodsReceiptNoteDto create(GoodsReceiptNoteDto dto) {
        GoodsReceiptNote entity = new GoodsReceiptNote();
        applyDtoToEntity(dto, entity);
        if (entity.getGrnNumber() == null || entity.getGrnNumber().isBlank()) {
            entity.setGrnNumber("GRN-" + java.time.Year.now().getValue() + "-" + String.format("%04d", 64 + new Random().nextInt(900)));
        }
        if (entity.getReceivedDate() == null) {
            entity.setReceivedDate(LocalDate.now());
        }

        PurchaseOrder po = entity.getPurchaseOrder();
        List<PurchaseOrderItem> poItems = po != null ? purchaseOrderItemRepository.findByPurchaseOrder_PoId(po.getPoId()) : List.of();
        int orderedQty = entity.getOrderedQuantity() != null && entity.getOrderedQuantity() > 0
                ? entity.getOrderedQuantity()
                : poItems.stream().mapToInt(it -> it.getQuantity() == null ? 0 : it.getQuantity()).sum();
        if (orderedQty == 0) orderedQty = 1;
        int receivedQty = entity.getReceivedQuantity() != null ? entity.getReceivedQuantity() : orderedQty;
        int damagedQty = entity.getDamagedQuantity() != null ? entity.getDamagedQuantity() : 0;

        entity.setOrderedQuantity(orderedQty);
        entity.setReceivedQuantity(receivedQty);
        entity.setDamagedQuantity(damagedQty);
        boolean isPartial = receivedQty < orderedQty || damagedQty > 0;
        entity.setStatus(isPartial ? "PARTIALLY_RECEIVED" : "RECEIVED");

        GoodsReceiptNote saved = repository.save(entity);

        if (!poItems.isEmpty() && poItems.get(0).getProduct() != null) {
            grnItemRepository.save(GoodsReceiptItem.builder()
                    .goodsReceiptNote(saved)
                    .product(poItems.get(0).getProduct())
                    .orderedQuantity(orderedQty)
                    .receivedQuantity(receivedQty)
                    .acceptedQuantity(Math.max(0, receivedQty - damagedQty))
                    .rejectedQuantity(damagedQty)
                    .build());
        }

        if (po != null) {
            if ("PAYMENT_PENDING".equalsIgnoreCase(po.getStatus())) {
                throw new IllegalStateException("Complete the pending payment before recording a receipt.");
            }
            if (!"PAID".equalsIgnoreCase(po.getStatus())) {
                po.setStatus(isPartial ? "PARTIALLY_RECEIVED" : "RECEIVED");
                purchaseOrderRepository.save(po);
            }

            // Notify Finance users & requester via notification + outbox
            String title = isPartial
                    ? "Partial Delivery Logged · " + po.getPoNumber()
                    : "Goods Receipt Confirmed · " + po.getPoNumber();
            String msg = isPartial
                    ? "Warehouse logged " + saved.getGrnNumber() + ": received " + receivedQty + " of " + orderedQty
                        + " units (damaged: " + damagedQty + "). PO remains PARTIALLY_RECEIVED."
                    : "Warehouse confirmed " + saved.getGrnNumber() + " (" + receivedQty + "/" + orderedQty
                        + " units). Finance 3-way match unlocked.";
            receivedByRepository.findAll().stream()
                    .filter(u -> u.getRole() != null && "FINANCE".equalsIgnoreCase(u.getRole().getRoleName()))
                    .forEach(finUser -> notificationService.createAndSendNotification(
                            finUser.getUserId(), title, msg, "GOODS_RECEIPT_NOTE", saved.getGrnId()));
            outboxService.publish("GoodsReceiptNote", String.valueOf(saved.getGrnId()),
                    isPartial ? "grn.partial" : "grn.confirmed",
                    isPartial ? "GRN_PARTIAL_RECEIPT" : "GRN_CONFIRMED",
                    Map.of("grnId", saved.getGrnId(), "grnNumber", saved.getGrnNumber(),
                            "poId", po.getPoId(), "poNumber", po.getPoNumber(),
                            "orderedQty", orderedQty, "receivedQty", receivedQty, "status", saved.getStatus()));
        }

        return toDto(saved);
    }

    @Override
    public GoodsReceiptNoteDto update(Long id, GoodsReceiptNoteDto dto) {
        GoodsReceiptNote entity = repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("GoodsReceiptNote not found with id: " + id));
        applyDtoToEntity(dto, entity);
        GoodsReceiptNote saved = repository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public GoodsReceiptNoteDto getById(Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new EntityNotFoundException("GoodsReceiptNote not found with id: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<GoodsReceiptNoteDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        repository.deleteById(id);
    }

    private void applyDtoToEntity(GoodsReceiptNoteDto dto, GoodsReceiptNote entity) {
        if (dto.getGrnNumber() != null && !dto.getGrnNumber().isBlank()) {
            entity.setGrnNumber(dto.getGrnNumber());
        }
        if (dto.getPurchaseOrderId() != null) {
            entity.setPurchaseOrder(purchaseOrderRepository.findById(dto.getPurchaseOrderId())
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with id: " + dto.getPurchaseOrderId())));
        } else if (dto.getPoNumber() != null && !dto.getPoNumber().isBlank()) {
            entity.setPurchaseOrder(purchaseOrderRepository.findByPoNumber(dto.getPoNumber().trim())
                .orElseThrow(() -> new EntityNotFoundException("PurchaseOrder not found with poNumber: " + dto.getPoNumber())));
        }
        if (dto.getReceivedById() != null) {
            entity.setReceivedBy(receivedByRepository.findById(dto.getReceivedById())
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + dto.getReceivedById())));
        } else if (entity.getReceivedBy() == null) {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getPrincipal() instanceof EpsPrincipal principal && principal.userId() != null) {
                receivedByRepository.findById(principal.userId()).ifPresent(entity::setReceivedBy);
            }
            if (entity.getReceivedBy() == null) {
                User fallback = receivedByRepository.findAll().stream().findFirst()
                        .orElseThrow(() -> new EntityNotFoundException("No receiver user found."));
                entity.setReceivedBy(fallback);
            }
        }
        if (dto.getReceivedDate() != null) entity.setReceivedDate(dto.getReceivedDate());
        if (dto.getOrderedQuantity() != null) entity.setOrderedQuantity(dto.getOrderedQuantity());
        if (dto.getReceivedQuantity() != null) entity.setReceivedQuantity(dto.getReceivedQuantity());
        if (dto.getDamagedQuantity() != null) entity.setDamagedQuantity(dto.getDamagedQuantity());
        if (dto.getPhotoKey() != null) entity.setPhotoKey(dto.getPhotoKey());
        if (dto.getRemarks() != null) entity.setRemarks(dto.getRemarks());
        if (dto.getStatus() != null) entity.setStatus(dto.getStatus());
    }

    private GoodsReceiptNoteDto toDto(GoodsReceiptNote entity) {
        GoodsReceiptNoteDto dto = new GoodsReceiptNoteDto();
        dto.setGrnId(entity.getGrnId());
        dto.setGrnNumber(entity.getGrnNumber());
        dto.setPurchaseOrderId(entity.getPurchaseOrder() != null ? entity.getPurchaseOrder().getPoId() : null);
        dto.setPoNumber(entity.getPurchaseOrder() != null ? entity.getPurchaseOrder().getPoNumber() : null);
        dto.setReceivedById(entity.getReceivedBy() != null ? entity.getReceivedBy().getUserId() : null);
        if (entity.getReceivedBy() != null) {
            dto.setReceivedByName((entity.getReceivedBy().getFirstName() + " " + (entity.getReceivedBy().getLastName() != null ? entity.getReceivedBy().getLastName() : "")).trim());
        }
        dto.setReceivedDate(entity.getReceivedDate());
        dto.setOrderedQuantity(entity.getOrderedQuantity());
        dto.setReceivedQuantity(entity.getReceivedQuantity());
        dto.setDamagedQuantity(entity.getDamagedQuantity());
        dto.setPhotoKey(entity.getPhotoKey());
        dto.setRemarks(entity.getRemarks());
        dto.setStatus(entity.getStatus());
        return dto;
    }
}
