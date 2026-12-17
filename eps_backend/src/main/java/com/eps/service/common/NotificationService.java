package com.eps.service.common;

import com.eps.dto.common.NotificationDto;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.entity.procurement.PurchaseRequisition;
import com.eps.entity.organization.User;
import com.eps.entity.supplier.Supplier;

import java.util.List;

public interface NotificationService {

    NotificationDto create(NotificationDto dto);

    NotificationDto update(Long id, NotificationDto dto);

    NotificationDto getById(Long id, Long userId);

    List<NotificationDto> getAll(Long userId);

    long unreadCount(Long userId);

    NotificationDto markAsRead(Long id, Long userId);

    void delete(Long id);

    /**
     * Create notification record in DB and send email to user
     */
    NotificationDto createAndSendNotification(Long userId, String title, String message, String referenceType, Long referenceId);

    /**
     * Send HTML email with purchase requisition details
     */
    void sendPurchaseDetailsEmail(User recipient, PurchaseRequisition requisition);

    /**
     * Send supplier welcome / registration email
     */
    void sendSupplierRegistrationEmail(Supplier supplier);

    /**
     * Send supplier welcome / registration email asynchronously with retry support
     */
    void sendSupplierRegistrationEmailAsync(Supplier supplier);

    /**
     * Send purchase order confirmation alert to a supplier
     */
    void sendSupplierPurchaseOrderAlert(Supplier supplier, PurchaseOrder purchaseOrder);

    /**
     * Send purchase order confirmation alert to a supplier asynchronously with retry support
     */
    void sendSupplierPurchaseOrderAlertAsync(Supplier supplier, PurchaseOrder purchaseOrder);
}