package com.eps.controller.common;

import com.eps.entity.finance.*;
import com.eps.entity.procurement.Cart;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.finance.*;
import com.eps.repository.organization.OrganizationRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.procurement.CartRepository;
import com.eps.repository.procurement.PurchaseOrderRepository;
import com.eps.repository.supplier.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping({"/api/exports", "/api/csv", "/api/admin/reports"})
@RequiredArgsConstructor
public class CsvExportController {
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final SupplierRepository supplierRepository;
    private final OrganizationRepository organizationRepository;
    private final CartRepository cartRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;

    @GetMapping(value = "/{dataset}/download", produces = "text/csv")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> download(@PathVariable String dataset) {
        return buildCsvResponse(dataset);
    }

    @GetMapping(value = "/download-csv", produces = "text/csv")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> downloadSystemCsvReports() {
        return buildCsvResponse("purchase-orders");
    }

    private ResponseEntity<byte[]> buildCsvResponse(String dataset) {
        String csv = switch (dataset.toLowerCase()) {
            case "users" -> users();
            case "products" -> products();
            case "suppliers" -> suppliers();
            case "organizations" -> organizations();
            case "carts" -> carts();
            case "purchase-orders" -> purchaseOrders();
            case "invoices" -> invoices();
            case "payments" -> payments();
            default -> throw new IllegalArgumentException("Unknown CSV dataset: " + dataset);
        };
        byte[] file = ("\uFEFF" + csv).getBytes(StandardCharsets.UTF_8);
        ContentDisposition contentDisposition = ContentDisposition.attachment()
                .filename(dataset + ".csv", StandardCharsets.UTF_8)
                .build();

        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .contentLength(file.length)
                .header(HttpHeaders.CONTENT_DISPOSITION, contentDisposition.toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(file);
    }

    private String users() { List<String[]> rows = new ArrayList<>(); rows.add(new String[]{"userId","employeeCode","firstName","lastName","email","phone","status","organizationId","roleId","createdAt"}); userRepository.findAll().forEach(u -> rows.add(new String[]{s(u.getUserId()),s(u.getEmployeeCode()),s(u.getFirstName()),s(u.getLastName()),s(u.getEmail()),s(u.getPhone()),s(u.getStatus()),s(u.getOrganization().getOrganizationId()),s(u.getRole().getRoleId()),s(u.getCreatedAt())})); return csv(rows); }
    private String products() { List<String[]> rows = new ArrayList<>(); rows.add(new String[]{"productId","sku","productName","brand","unit","price","status","minimumStock","reorderLevel"}); productRepository.findAll().forEach(p -> rows.add(new String[]{s(p.getProductId()),s(p.getSku()),s(p.getProductName()),s(p.getBrand()),s(p.getUnit()),s(p.getPrice()),s(p.getStatus()),s(p.getMinimumStock()),s(p.getReorderLevel())})); return csv(rows); }
    private String suppliers() { List<String[]> rows = new ArrayList<>(); rows.add(new String[]{"supplierId","supplierCode","supplierName","email","phone","city","state","country","rating","status"}); supplierRepository.findAll().forEach(x -> rows.add(new String[]{s(x.getSupplierId()),s(x.getSupplierCode()),s(x.getSupplierName()),s(x.getEmail()),s(x.getPhone()),s(x.getCity()),s(x.getState()),s(x.getCountry()),s(x.getRating()),s(x.getStatus())})); return csv(rows); }
    private String organizations() { List<String[]> rows = new ArrayList<>(); rows.add(new String[]{"organizationId","organizationCode","organizationName","email","phone","city","state","country","status"}); organizationRepository.findAll().forEach(x -> rows.add(new String[]{s(x.getOrganizationId()),s(x.getOrganizationCode()),s(x.getOrganizationName()),s(x.getEmail()),s(x.getPhone()),s(x.getCity()),s(x.getState()),s(x.getCountry()),s(x.getStatus())})); return csv(rows); }
    private String carts() { List<String[]> rows = new ArrayList<>(); rows.add(new String[]{"cartId","userId","cartStatus","cartItemId","productId","quantity","unitPrice","lineTotal"}); for (Cart c : cartRepository.findAll()) for (var i : c.getItems()) rows.add(new String[]{s(c.getCartId()),s(c.getUser().getUserId()),s(c.getStatus()),s(i.getCartItemId()),s(i.getProduct().getProductId()),s(i.getQuantity()),s(i.getUnitPrice()),s(i.getUnitPrice() == null || i.getQuantity() == null ? null : i.getUnitPrice().multiply(java.math.BigDecimal.valueOf(i.getQuantity())))}); return csv(rows); }
    private String purchaseOrders() { List<String[]> rows = new ArrayList<>(); rows.add(new String[]{"poId","poNumber","supplierId","orderDate","expectedDeliveryDate","totalAmount","taxAmount","discount","grandTotal","status"}); purchaseOrderRepository.findAll().forEach(x -> rows.add(new String[]{s(x.getPoId()),s(x.getPoNumber()),s(x.getSupplier().getSupplierId()),s(x.getOrderDate()),s(x.getExpectedDeliveryDate()),s(x.getTotalAmount()),s(x.getTaxAmount()),s(x.getDiscount()),s(x.getGrandTotal()),s(x.getStatus())})); return csv(rows); }
    private String invoices() { List<String[]> rows = new ArrayList<>(); rows.add(new String[]{"invoiceId","invoiceNumber","supplierId","purchaseOrderId","invoiceDate","subtotal","tax","discount","totalAmount","status"}); invoiceRepository.findAll().forEach(x -> rows.add(new String[]{s(x.getInvoiceId()),s(x.getInvoiceNumber()),s(x.getSupplier().getSupplierId()),s(x.getPurchaseOrder() == null ? null : x.getPurchaseOrder().getPoId()),s(x.getInvoiceDate()),s(x.getSubtotal()),s(x.getTax()),s(x.getDiscount()),s(x.getTotalAmount()),s(x.getStatus())})); return csv(rows); }
    private String payments() { List<String[]> rows = new ArrayList<>(); rows.add(new String[]{"paymentId","invoiceId","paymentReference","paymentMethod","paymentDate","amount","paymentStatus","remarks"}); paymentRepository.findAll().forEach(x -> rows.add(new String[]{s(x.getPaymentId()),s(x.getInvoice().getInvoiceId()),s(x.getPaymentReference()),s(x.getPaymentMethod()),s(x.getPaymentDate()),s(x.getAmount()),s(x.getPaymentStatus()),s(x.getRemarks())})); return csv(rows); }
    private String csv(List<String[]> rows) { StringBuilder out = new StringBuilder(); rows.forEach(row -> { for (int i = 0; i < row.length; i++) { if (i > 0) out.append(','); out.append(escape(row[i])); } out.append('\n'); }); return out.toString(); }
    private String escape(String value) { if (value == null) return ""; return '"' + value.replace("\"", "\"\"") + '"'; }
    private String s(Object value) { return value == null ? null : value.toString(); }
}
