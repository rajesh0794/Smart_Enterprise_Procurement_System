package com.eps.service.common.impl;

import com.eps.dto.common.NotificationDto;
import com.eps.entity.common.Notification;
import com.eps.entity.organization.User;
import com.eps.entity.procurement.PurchaseOrder;
import com.eps.entity.procurement.PurchaseRequisition;
import com.eps.entity.supplier.Supplier;
import com.eps.repository.common.NotificationRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.service.common.NotificationService;
import jakarta.mail.internet.MimeMessage;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationServiceImpl implements NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationServiceImpl.class);
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    private final ApplicationEventPublisher events;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    private boolean mailConfigured() {
        return mailSender != null && !mailUsername.isBlank() && !mailPassword.isBlank();
    }

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Override
    public NotificationDto create(NotificationDto dto) {
        Notification entity = new Notification();
        applyDtoToEntity(dto, entity);
        Notification saved = notificationRepository.save(entity);
        return toDto(saved);
    }

    @Override
    public NotificationDto update(Long id, NotificationDto dto) {
        Notification entity = notificationRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Notification not found with id: " + id));
        applyDtoToEntity(dto, entity);
        Notification saved = notificationRepository.save(entity);
        return toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public NotificationDto getById(Long id, Long userId) {
        return toDto(ownedNotification(id, userId));
    }

    private Notification ownedNotification(Long id, Long userId) {
        return notificationRepository.findByNotificationIdAndUser_UserId(id, userId)
                .orElseThrow(() -> new EntityNotFoundException("Notification not found with id: " + id));
    }

    @Override
    public NotificationDto markAsRead(Long id, Long userId) {
        Notification notification = ownedNotification(id, userId);
        notification.setIsRead(true);
        return toDto(notification);
    }

    @Override
    @Transactional(readOnly = true)
    public long unreadCount(Long userId) {
        return notificationRepository.countByUser_UserIdAndIsReadFalse(userId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificationDto> getAll(Long userId) {
        return notificationRepository.findByUser_UserIdOrderByNotificationIdDesc(userId)
                .stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Override
    public void delete(Long id) {
        notificationRepository.deleteById(id);
    }

    /**
     * Create notification in DB and send plain text email
     */
    @Override
    @Transactional
    public NotificationDto createAndSendNotification(Long userId, String title, String message, String referenceType, Long referenceId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + userId));

        // 1. Save notification to DB
        Notification notification = new Notification();
        notification.setUser(user);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setReferenceType(referenceType);
        notification.setReferenceId(referenceId);
        notification.setIsRead(false);
        notification.setCreatedAt(LocalDateTime.now());

        Notification saved = notificationRepository.save(notification);
        log.info("Notification persisted to DB with ID: {}", saved.getNotificationId());

        events.publishEvent(toDto(saved));

        // 2. Attempt to send simple email
        if (mailConfigured() && user.getEmail() != null && !user.getEmail().isBlank()) {
            try {
                sendSimpleEmail(user.getEmail(), title, message);
                log.info("Email sent to: {}", user.getEmail());
            } catch (Exception e) {
                log.error("Failed to send email to {}: {}", user.getEmail(), e.getMessage(), e);
            }
        } else {
            log.warn("Mail sender not configured or user email missing. Notification logged to DB only.");
        }

        return toDto(saved);
    }

    /**
     * Send HTML email with rich purchase requisition details
     */
    @Override
    public void sendPurchaseDetailsEmail(User recipient, PurchaseRequisition requisition) {
        if (!mailConfigured()) {
            log.warn("MailSender not configured. Skipping email dispatch.");
            return;
        }

        if (recipient == null || recipient.getEmail() == null || recipient.getEmail().isBlank()) {
            log.warn("Recipient email is missing. Cannot send notification.");
            return;
        }

        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(recipient.getEmail());
            helper.setSubject("Purchase Requisition #" + requisition.getRequestId() + " - " + requisition.getStatus());
            helper.setFrom("noreply@eps.com");

            // Build HTML Email with Purchase Details
            String htmlContent = buildPurchaseDetailsHtml(recipient, requisition);
            helper.setText(htmlContent, true); // true = HTML content

            mailSender.send(mimeMessage);
            log.info("HTML purchase details email sent successfully to: {}", recipient.getEmail());

        } catch (Exception e) {
            log.error("Failed to send purchase details email to {}: {}", recipient.getEmail(), e.getMessage(), e);
        }
    }

    @Override
    public void sendSupplierRegistrationEmail(Supplier supplier) {
        sendSupplierRegistrationEmailWithRetry(supplier, 0);
    }

    @Override
    @Async("emailTaskExecutor")
    public void sendSupplierRegistrationEmailAsync(Supplier supplier) {
        sendSupplierRegistrationEmailWithRetry(supplier, 0);
    }

    @Override
    public void sendSupplierPurchaseOrderAlert(Supplier supplier, PurchaseOrder purchaseOrder) {
        sendSupplierPurchaseOrderAlertWithRetry(supplier, purchaseOrder, 0);
    }

    @Override
    @Async("emailTaskExecutor")
    public void sendSupplierPurchaseOrderAlertAsync(Supplier supplier, PurchaseOrder purchaseOrder) {
        sendSupplierPurchaseOrderAlertWithRetry(supplier, purchaseOrder, 0);
    }

    private void sendSupplierRegistrationEmailWithRetry(Supplier supplier, int attempt) {
        if (!mailConfigured()) {
            log.warn("MailSender not configured. Skipping supplier registration email.");
            return;
        }

        if (supplier == null || supplier.getEmail() == null || supplier.getEmail().isBlank()) {
            log.warn("Supplier email is missing. Cannot send supplier registration email.");
            return;
        }

        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(supplier.getEmail());
            helper.setSubject("Supplier Account Registered - " + supplier.getSupplierName());
            helper.setFrom("noreply@eps.com");
            helper.setText(buildSupplierRegistrationHtml(supplier), true);

            mailSender.send(mimeMessage);
            log.info("Supplier registration email sent to {}", supplier.getEmail());
        } catch (Exception e) {
            if (attempt < 3) {
                log.warn("Supplier registration email failed for {} (attempt {}/3). Retrying.", supplier.getEmail(), attempt + 1, e);
                try {
                    Thread.sleep(1000L * (attempt + 1));
                } catch (InterruptedException interruptedException) {
                    Thread.currentThread().interrupt();
                }
                sendSupplierRegistrationEmailWithRetry(supplier, attempt + 1);
            } else {
                log.error("Supplier registration email failed permanently for {}: {}", supplier.getEmail(), e.getMessage(), e);
            }
        }
    }

    private void sendSupplierPurchaseOrderAlertWithRetry(Supplier supplier, PurchaseOrder purchaseOrder, int attempt) {
        if (!mailConfigured()) {
            log.warn("MailSender not configured. Skipping supplier PO alert.");
            return;
        }

        if (supplier == null || supplier.getEmail() == null || supplier.getEmail().isBlank()) {
            log.warn("Supplier email is missing. Cannot send PO alert for PO {}.",
                    purchaseOrder != null ? purchaseOrder.getPoNumber() : "unknown");
            return;
        }

        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(supplier.getEmail());
            helper.setSubject("Purchase Order Confirmed: " + purchaseOrder.getPoNumber());
            helper.setFrom("noreply@eps.com");
            helper.setText(buildSupplierPurchaseOrderHtml(supplier, purchaseOrder), true);

            mailSender.send(mimeMessage);
            log.info("Supplier PO alert sent to {} for PO {}", supplier.getEmail(), purchaseOrder.getPoNumber());
        } catch (Exception e) {
            if (attempt < 3) {
                log.warn("Supplier PO email failed for {} (attempt {}/3). Retrying.", supplier.getEmail(), attempt + 1, e);
                try {
                    Thread.sleep(1000L * (attempt + 1));
                } catch (InterruptedException interruptedException) {
                    Thread.currentThread().interrupt();
                }
                sendSupplierPurchaseOrderAlertWithRetry(supplier, purchaseOrder, attempt + 1);
            } else {
                log.error("Supplier PO email failed permanently for {}: {}", supplier.getEmail(), e.getMessage(), e);
            }
        }
    }

    private String buildSupplierRegistrationHtml(Supplier supplier) {
        StringBuilder html = new StringBuilder();
        html.append("<!DOCTYPE html><html><body style='font-family:Segoe UI,sans-serif;color:#333;'>");
        html.append("<div style='max-width:600px;margin:0 auto;padding:20px;'>");
        html.append("<h2 style='color:#667eea;'>Supplier Registration Successful</h2>");
        html.append("<p>Dear <b>").append(escapeHtml(supplier.getSupplierName())).append("</b>,</p>");
        html.append("<p>Your supplier account has been created successfully in the Enterprise Procurement System.</p>");
        html.append("<table style='width:100%;border-collapse:collapse;'>");
        html.append(row("Supplier Name", supplier.getSupplierName()));
        html.append(row("Supplier Code", supplier.getSupplierCode()));
        html.append(row("Email", supplier.getEmail()));
        html.append(row("Status", supplier.getStatus()));
        html.append("</table>");
        html.append("<p style='margin-top:20px;'>You can now receive purchase order updates and supplier notifications from EPS.</p>");
        html.append("<p style='font-size:13px;color:#666;'>Enterprise Procurement System (EPS)</p>");
        html.append("</div></body></html>");
        return html.toString();
    }

    private String buildSupplierPurchaseOrderHtml(Supplier supplier, PurchaseOrder purchaseOrder) {
        StringBuilder html = new StringBuilder();
        html.append("<!DOCTYPE html><html><body style='font-family:Segoe UI,sans-serif;color:#333;'>");
        html.append("<div style='max-width:600px;margin:0 auto;padding:20px;'>");
        html.append("<h2 style='color:#667eea;'>Purchase Order Confirmation</h2>");
        html.append("<p>Dear <b>").append(escapeHtml(supplier.getSupplierName())).append("</b>,</p>");
        html.append("<p>A purchase order has been confirmed and requires your attention:</p>");
        html.append("<table style='width:100%;border-collapse:collapse;'>");
        html.append(row("PO Number", purchaseOrder.getPoNumber()));
        html.append(row("Order Date", purchaseOrder.getOrderDate() != null ? purchaseOrder.getOrderDate().toString() : "N/A"));
        html.append(row("Expected Delivery", purchaseOrder.getExpectedDeliveryDate() != null
                ? purchaseOrder.getExpectedDeliveryDate().toString() : "N/A"));
        html.append(row("Grand Total", purchaseOrder.getGrandTotal() != null
                ? purchaseOrder.getGrandTotal().toPlainString() : "N/A"));
        html.append(row("Status", purchaseOrder.getStatus()));
        html.append("</table>");
        html.append("<p style='margin-top:20px;font-size:13px;color:#666;'>Enterprise Procurement System (EPS)</p>");
        html.append("</div></body></html>");
        return html.toString();
    }

    private String row(String label, String value) {
        return "<tr><th style='text-align:left;padding:8px;border:1px solid #ddd;background:#f2f2f2;'>"
                + escapeHtml(label) + "</th><td style='padding:8px;border:1px solid #ddd;'>"
                + escapeHtml(value == null ? "N/A" : value) + "</td></tr>";
    }

    /**
     * Build HTML email body with purchase requisition details
     */
    private String buildPurchaseDetailsHtml(User recipient, PurchaseRequisition requisition) {
        StringBuilder html = new StringBuilder();

        html.append("<!DOCTYPE html>\n");
        html.append("<html>\n");
        html.append("<head>\n");
        html.append("  <meta charset='UTF-8'>\n");
        html.append("  <style>\n");
        html.append("    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #333; }\n");
        html.append("    .container { max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9; }\n");
        html.append("    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }\n");
        html.append("    h1 { margin: 0; font-size: 24px; }\n");
        html.append("    .content { background-color: white; padding: 20px; border: 1px solid #e0e0e0; }\n");
        html.append("    .details-table { width: 100%; border-collapse: collapse; margin: 15px 0; }\n");
        html.append("    .details-table th { background-color: #f2f2f2; padding: 10px; text-align: left; border: 1px solid #ddd; font-weight: bold; }\n");
        html.append("    .details-table td { padding: 10px; border: 1px solid #ddd; }\n");
        html.append("    .status-completed { color: #28a745; font-weight: bold; font-size: 16px; }\n");
        html.append("    .footer { background-color: #f9f9f9; padding: 15px; text-align: center; font-size: 12px; color: #666; }\n");
        html.append("  </style>\n");
        html.append("</head>\n");
        html.append("<body>\n");

        // Header
        html.append("  <div class='container'>\n");
        html.append("    <div class='header'>\n");
        html.append("      <h1>&#10003; Purchase Requisition Completed</h1>\n");
        html.append("    </div>\n");

        // Content
        html.append("    <div class='content'>\n");
        html.append("      <p>Dear <b>").append(escapeHtml(recipient.getFirstName())).append("</b>,</p>\n");
        html.append("      <p>Your purchase requisition has been successfully processed and completed. Please find the details below:</p>\n");

        // Details Table
        html.append("      <table class='details-table'>\n");
        html.append("        <tr>\n");
        html.append("          <th>Requisition ID</th>\n");
        html.append("          <td>#").append(requisition.getRequestId()).append("</td>\n");
        html.append("        </tr>\n");

        html.append("        <tr>\n");
        html.append("          <th>Request Number</th>\n");
        html.append("          <td>").append(escapeHtml(requisition.getRequestNumber())).append("</td>\n");
        html.append("        </tr>\n");

        html.append("        <tr>\n");
        html.append("          <th>Status</th>\n");
        html.append("          <td><span class='status-completed'>").append(requisition.getStatus()).append("</span></td>\n");
        html.append("        </tr>\n");

        html.append("        <tr>\n");
        html.append("          <th>Priority</th>\n");
        html.append("          <td>").append(escapeHtml(requisition.getPriority() != null ? requisition.getPriority() : "N/A")).append("</td>\n");
        html.append("        </tr>\n");

        if (requisition.getRequestDate() != null) {
            html.append("        <tr>\n");
            html.append("          <th>Request Date</th>\n");
            html.append("          <td>").append(requisition.getRequestDate()).append("</td>\n");
            html.append("        </tr>\n");
        }

        if (requisition.getRequiredDate() != null) {
            html.append("        <tr>\n");
            html.append("          <th>Required Date</th>\n");
            html.append("          <td>").append(requisition.getRequiredDate()).append("</td>\n");
            html.append("        </tr>\n");
        }

        if (requisition.getRemarks() != null && !requisition.getRemarks().isBlank()) {
            html.append("        <tr>\n");
            html.append("          <th>Remarks</th>\n");
            html.append("          <td>").append(escapeHtml(requisition.getRemarks())).append("</td>\n");
            html.append("        </tr>\n");
        }

        html.append("      </table>\n");

        html.append("      <p style='margin-top: 20px; font-size: 14px;'>\n");
        html.append("        If you have any questions, please contact the procurement department.\n");
        html.append("      </p>\n");
        html.append("    </div>\n");

        // Footer
        html.append("    <div class='footer'>\n");
        html.append("      <p>Enterprise Procurement System (EPS)<br/>\n");
        html.append("      Generated on: ").append(LocalDateTime.now().format(DATE_FORMATTER)).append("<br/>\n");
        html.append("      This is an automated message. Please do not reply to this email.</p>\n");
        html.append("    </div>\n");
        html.append("  </div>\n");
        html.append("</body>\n");
        html.append("</html>\n");

        return html.toString();
    }

    /**
     * Send simple text email
     */
    private void sendSimpleEmail(String recipientEmail, String subject, String body) {
        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setTo(recipientEmail);
            helper.setSubject(subject);
            helper.setFrom("noreply@eps.com");
            helper.setText(body, false); // false = plain text

            mailSender.send(mimeMessage);
        } catch (Exception e) {
            log.error("Failed to send simple email: {}", e.getMessage(), e);
        }
    }

    /**
     * Escape HTML special characters to prevent XSS
     */
    private String escapeHtml(String text) {
        if (text == null) return "";
        return text.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    private void applyDtoToEntity(NotificationDto dto, Notification entity) {
        if (dto.getUserId() != null) {
            entity.setUser(userRepository.findById(dto.getUserId())
                    .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + dto.getUserId())));
        }
        entity.setTitle(dto.getTitle());
        entity.setMessage(dto.getMessage());
        entity.setReferenceType(dto.getReferenceType());
        entity.setReferenceId(dto.getReferenceId());
        if (dto.getIsRead() != null) entity.setIsRead(dto.getIsRead());
    }

    private NotificationDto toDto(Notification entity) {
        NotificationDto dto = new NotificationDto();
        dto.setNotificationId(entity.getNotificationId());
        dto.setUserId(entity.getUser() != null ? entity.getUser().getUserId() : null);
        dto.setTitle(entity.getTitle());
        dto.setMessage(entity.getMessage());
        dto.setReferenceType(entity.getReferenceType());
        dto.setReferenceId(entity.getReferenceId());
        dto.setIsRead(entity.getIsRead());
        dto.setCreatedAt(entity.getCreatedAt());
        return dto;
    }
}