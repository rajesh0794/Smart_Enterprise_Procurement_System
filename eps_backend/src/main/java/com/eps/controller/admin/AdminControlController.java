package com.eps.controller.admin;

import com.eps.dto.catalog.CategoryDto;
import com.eps.dto.catalog.ProductDto;
import com.eps.dto.organization.UserDto;
import com.eps.entity.auth.LoginAttemptLog;
import com.eps.entity.auth.RefreshToken;
import com.eps.entity.catalog.Category;
import com.eps.entity.catalog.Product;
import com.eps.entity.common.OutboxEvent;
import com.eps.entity.common.SystemConfig;
import com.eps.entity.finance.Budget;
import com.eps.entity.organization.CostCenter;
import com.eps.entity.organization.Department;
import com.eps.entity.organization.Role;
import com.eps.entity.organization.User;
import com.eps.entity.supplier.Supplier;
import com.eps.exception.BusinessRuleException;
import com.eps.exception.ResourceNotFoundException;
import com.eps.repository.auth.LoginAttemptLogRepository;
import com.eps.repository.auth.RefreshTokenRepository;
import com.eps.repository.catalog.CategoryRepository;
import com.eps.repository.catalog.ProductRepository;
import com.eps.repository.common.OutboxEventRepository;
import com.eps.repository.common.StorageErrorLogRepository;
import com.eps.repository.common.SystemConfigRepository;
import com.eps.repository.finance.BudgetRepository;
import com.eps.repository.organization.CostCenterRepository;
import com.eps.repository.organization.DepartmentRepository;
import com.eps.repository.organization.RoleRepository;
import com.eps.repository.organization.UserRepository;
import com.eps.repository.supplier.SupplierRepository;
import com.eps.security.EpsPrincipal;
import com.eps.service.catalog.CategoryService;
import com.eps.service.catalog.ProductService;
import com.eps.service.common.NeonS3StorageService;
import com.eps.service.common.NotificationService;
import com.eps.service.common.OutboxRelayService;
import com.eps.service.common.SseNotificationHub;
import com.eps.service.organization.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin/control")
@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
@RequiredArgsConstructor
public class AdminControlController {

    private final UserService userService;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final DepartmentRepository departmentRepository;
    private final CostCenterRepository costCenterRepository;
    private final BudgetRepository budgetRepository;
    private final SupplierRepository supplierRepository;
    private final SystemConfigRepository systemConfigRepository;
    private final LoginAttemptLogRepository loginAttemptLogRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final OutboxEventRepository outboxEventRepository;
    private final OutboxRelayService outboxRelayService;
    private final StorageErrorLogRepository storageErrorLogRepository;
    private final SseNotificationHub sseNotificationHub;
    private final NeonS3StorageService storageService;
    private final NotificationService notificationService;
    private final PasswordEncoder passwordEncoder;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final CategoryService categoryService;
    private final ProductService productService;

    // ---------------------------------------------------------
    // A. User Management & Role / Department / Manager Assignment
    // ---------------------------------------------------------
    @GetMapping("/users")
    @Transactional(readOnly = true)
    public Map<String, Object> listUsersAndMeta() {
        return Map.of(
                "users", userService.getAll(),
                "roles", roleRepository.findAll().stream().map(r -> Map.of("roleId", r.getRoleId(), "roleName", r.getRoleName())).toList(),
                "departments", departmentRepository.findAll().stream().map(d -> Map.of(
                        "departmentId", d.getDepartmentId(),
                        "departmentName", d.getDepartmentName(),
                        "departmentCode", d.getDepartmentCode() != null ? d.getDepartmentCode() : "",
                        "costCenter", d.getCostCenter() != null ? d.getCostCenter() : ""
                )).toList()
        );
    }

    @PostMapping("/users")
    @Transactional
    public UserDto createUser(@RequestBody UserDto dto) {
        if (dto.getMustChangePassword() == null) dto.setMustChangePassword(true);
        return userService.create(dto);
    }

    @PatchMapping("/users/{userId}")
    @Transactional
    public UserDto updateUser(@PathVariable Long userId, @RequestBody Map<String, Object> body) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        if (body.get("roleId") != null) {
            Long roleId = Long.valueOf(String.valueOf(body.get("roleId")));
            Role role = roleRepository.findById(roleId).orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleId));
            user.setRole(role);
        } else if (body.get("roleName") != null) {
            String rn = String.valueOf(body.get("roleName")).trim().toUpperCase();
            Role role = roleRepository.findByRoleName(rn).orElseThrow(() -> new ResourceNotFoundException("Role not found: " + rn));
            user.setRole(role);
        }
        if (body.get("departmentId") != null) {
            Long deptId = Long.valueOf(String.valueOf(body.get("departmentId")));
            Department dept = departmentRepository.findById(deptId).orElseThrow(() -> new ResourceNotFoundException("Department not found: " + deptId));
            user.setDepartment(dept);
        }
        if (body.containsKey("managerId")) {
            if (body.get("managerId") == null || String.valueOf(body.get("managerId")).isBlank()) {
                user.setManager(null);
            } else {
                Long mgrId = Long.valueOf(String.valueOf(body.get("managerId")));
                user.setManager(userRepository.findById(mgrId).orElse(null));
            }
        }
        if (body.get("status") != null) {
            user.setStatus(String.valueOf(body.get("status")).trim().toUpperCase());
        }
        userRepository.save(user);
        return userService.getById(userId);
    }

    // ---------------------------------------------------------
    // B. Login Issue Handling (Unlock, Reset Password, Force Logout, Attempt Log)
    // ---------------------------------------------------------
    @PostMapping("/users/{userId}/unlock")
    @Transactional
    public Map<String, Object> unlockUser(@PathVariable Long userId, @RequestBody Map<String, String> body) {
        String reason = body != null ? body.get("reason") : null;
        if (reason == null || reason.isBlank()) {
            throw new BusinessRuleException("A mandatory reason is required to unlock a locked account.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        user.setFailedAttempts(0);
        user.setLockedUntil(null);
        user.setUnlockReason(reason.trim());
        user.setUnlockedBy(resolveAdminId());
        user.setUnlockedAt(LocalDateTime.now());
        user.setStatus("ACTIVE");
        userRepository.save(user);
        return Map.of("userId", userId, "email", user.getEmail(), "unlocked", true, "reason", reason.trim());
    }

    @PostMapping("/users/{userId}/reset-password")
    @Transactional
    public Map<String, Object> resetPassword(@PathVariable Long userId, @RequestBody(required = false) Map<String, String> body) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        String tempPassword = body != null && body.get("temporaryPassword") != null && !body.get("temporaryPassword").isBlank()
                ? body.get("temporaryPassword").trim()
                : "Temp#" + UUID.randomUUID().toString().substring(0, 8);
        user.setPassword(passwordEncoder.encode(tempPassword));
        user.setMustChangePassword(true);
        user.setFailedAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);

        try {
            notificationService.createAndSendNotification(user.getUserId(),
                    "Temporary Password Reset",
                    "An Administrator reset your EPS password. Temporary password: " + tempPassword
                            + ". You will be required to change it on next login.",
                    "USER", user.getUserId());
        } catch (Exception ignored) {
        }
        return Map.of(
                "userId", userId,
                "email", user.getEmail(),
                "temporaryPassword", tempPassword,
                "mustChangePassword", true
        );
    }

    @PostMapping("/users/{userId}/force-logout")
    @Transactional
    public Map<String, Object> forceLogout(@PathVariable Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        List<RefreshToken> activeTokens = refreshTokenRepository.findBySubjectEmailIgnoreCaseAndRevokedFalse(user.getEmail());
        for (RefreshToken t : activeTokens) {
            t.setRevoked(true);
            refreshTokenRepository.save(t);
        }
        return Map.of("userId", userId, "email", user.getEmail(), "revokedTokens", activeTokens.size());
    }

    @GetMapping("/login-attempts")
    @Transactional(readOnly = true)
    public Map<String, Object> loginAttempts() {
        List<LoginAttemptLog> logs = loginAttemptLogRepository.findTop100ByOrderByAttemptedAtDesc();
        Map<String, Set<String>> failedEmailsByIp = new HashMap<>();
        for (LoginAttemptLog l : logs) {
            if (!Boolean.TRUE.equals(l.getSuccess()) && l.getIpAddress() != null) {
                failedEmailsByIp.computeIfAbsent(l.getIpAddress(), k -> new HashSet<>()).add(l.getEmail());
            }
        }
        List<Map<String, Object>> suspiciousIps = failedEmailsByIp.entrySet().stream()
                .filter(e -> e.getValue().size() >= 2)
                .map(e -> Map.<String, Object>of(
                        "ipAddress", e.getKey(),
                        "distinctFailedAccounts", e.getValue().size(),
                        "accounts", e.getValue()
                ))
                .toList();
        return Map.of("attempts", logs, "suspiciousIps", suspiciousIps);
    }

    // ---------------------------------------------------------
    // C. Master Data & Configuration (Cost Centers, Budgets, Thresholds, Suppliers)
    // ---------------------------------------------------------
    @GetMapping("/master-data")
    @Transactional(readOnly = true)
    public Map<String, Object> getMasterData() {
        List<Map<String, Object>> budgets = budgetRepository.findAll().stream().map(b -> {
            Map<String, Object> bm = new LinkedHashMap<>();
            bm.put("budgetId", b.getBudgetId());
            bm.put("departmentId", b.getDepartment() != null ? b.getDepartment().getDepartmentId() : null);
            bm.put("departmentName", b.getDepartment() != null ? b.getDepartment().getDepartmentName() : "");
            bm.put("quarter", b.getQuarter() != null ? b.getQuarter() : "Q3");
            bm.put("fiscalYear", b.getFiscalYear());
            bm.put("allocatedAmount", b.getAllocatedAmount());
            bm.put("utilizedAmount", b.getUtilizedAmount());
            return bm;
        }).toList();

        return Map.of(
                "costCenters", costCenterRepository.findAll().stream().map(c -> Map.of(
                        "costCenterId", c.getCostCenterId(),
                        "code", c.getCode(),
                        "name", c.getName(),
                        "departmentId", c.getDepartment() != null ? c.getDepartment().getDepartmentId() : 0L,
                        "departmentName", c.getDepartment() != null ? c.getDepartment().getDepartmentName() : "",
                        "status", c.getStatus()
                )).toList(),
                "budgets", budgets,
                "configs", systemConfigRepository.findAll(),
                "suppliers", supplierRepository.findAll()
        );
    }

    @PostMapping("/cost-centers")
    @Transactional
    public Map<String, Object> createCostCenter(@RequestBody Map<String, Object> body) {
        String code = String.valueOf(body.getOrDefault("code", "")).trim().toUpperCase();
        String name = String.valueOf(body.getOrDefault("name", "")).trim();
        if (code.isBlank() || name.isBlank()) {
            throw new BusinessRuleException("Cost center code and name are required.");
        }
        Department dept = body.get("departmentId") != null
                ? departmentRepository.findById(Long.valueOf(String.valueOf(body.get("departmentId")))).orElse(null)
                : null;
        CostCenter cc = costCenterRepository.findByCodeIgnoreCase(code)
                .orElseGet(() -> CostCenter.builder().code(code).build());
        cc.setName(name);
        cc.setDepartment(dept);
        cc.setStatus("ACTIVE");
        CostCenter saved = costCenterRepository.save(cc);
        return Map.of("costCenterId", saved.getCostCenterId(), "code", saved.getCode(), "name", saved.getName());
    }

    @PutMapping("/budgets/{budgetId}")
    @Transactional
    public Map<String, Object> updateBudget(@PathVariable Long budgetId, @RequestBody Map<String, Object> body) {
        Budget budget = budgetRepository.findById(budgetId)
                .orElseThrow(() -> new ResourceNotFoundException("Budget not found: " + budgetId));
        if (body.get("allocatedAmount") != null) {
            budget.setAllocatedAmount(new BigDecimal(String.valueOf(body.get("allocatedAmount"))));
        }
        if (body.get("quarter") != null) {
            budget.setQuarter(String.valueOf(body.get("quarter")));
        }
        budgetRepository.save(budget);
        return Map.of("budgetId", budget.getBudgetId(), "allocatedAmount", budget.getAllocatedAmount(), "quarter", budget.getQuarter());
    }

    @PutMapping("/configs")
    @Transactional
    public List<SystemConfig> updateConfigs(@RequestBody Map<String, String> updates) {
        Long adminId = resolveAdminId();
        for (Map.Entry<String, String> entry : updates.entrySet()) {
            SystemConfig cfg = systemConfigRepository.findById(entry.getKey())
                    .orElseGet(() -> SystemConfig.builder().configKey(entry.getKey()).build());
            cfg.setConfigValue(entry.getValue());
            cfg.setUpdatedBy(adminId);
            systemConfigRepository.save(cfg);
        }
        return systemConfigRepository.findAll();
    }

    @PostMapping("/suppliers/{supplierId}/blacklist")
    @Transactional
    public Supplier toggleSupplierBlacklist(@PathVariable Long supplierId, @RequestBody Map<String, Object> body) {
        Supplier sup = supplierRepository.findById(supplierId)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found: " + supplierId));
        boolean blacklist = Boolean.parseBoolean(String.valueOf(body.getOrDefault("blacklisted", true)));
        String reason = body.get("reason") != null ? String.valueOf(body.get("reason")) : "";
        if (blacklist && reason.isBlank()) {
            throw new BusinessRuleException("A reason is mandatory when blacklisting a supplier.");
        }
        sup.setBlacklisted(blacklist);
        sup.setBlacklistReason(blacklist ? reason.trim() : null);
        sup.setStatus(blacklist ? "INACTIVE" : "ACTIVE");
        return supplierRepository.save(sup);
    }

    // ---------------------------------------------------------
    // D. System Health (Outbox Queue + Retry, SSE, Email, S3)
    // ---------------------------------------------------------
    @GetMapping("/system-health")
    @Transactional(readOnly = true)
    public Map<String, Object> systemHealth() {
        List<OutboxEvent> events = outboxEventRepository.findTop100ByOrderByCreatedAtDesc();
        long pending = events.stream().filter(e -> "PENDING".equalsIgnoreCase(e.getStatus())).count();
        long sent = events.stream().filter(e -> "SENT".equalsIgnoreCase(e.getStatus())).count();
        long failed = events.stream().filter(e -> "DEAD_LETTER".equalsIgnoreCase(e.getStatus())).count();
        long emailFailures = events.stream()
                .filter(e -> e.getLastError() != null && e.getLastError().toLowerCase().contains("mail"))
                .count();
        return Map.of(
                "outboxPending", pending,
                "outboxSent", sent,
                "outboxFailed", failed,
                "outboxEvents", events,
                "activeSseConnections", sseNotificationHub.activeConnectionCount(),
                "emailDeliveryFailures", emailFailures,
                "s3Configured", storageService.isConfigured(),
                "storageErrors", storageErrorLogRepository.findTop50ByOrderByCreatedAtDesc()
        );
    }

    @PostMapping("/outbox/{eventId}/retry")
    @Transactional
    public OutboxEvent retryOutbox(@PathVariable String eventId) {
        OutboxEvent evt = outboxEventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Outbox event not found: " + eventId));
        evt.setStatus("PENDING");
        evt.setLastError(null);
        outboxEventRepository.save(evt);
        outboxRelayService.relayPendingEvents();
        return outboxEventRepository.findById(eventId).orElse(evt);
    }

    // ---------------------------------------------------------
    // E. Catalog CSV Import (Categories & Products)
    // ---------------------------------------------------------
    @PostMapping("/categories/import-csv")
    @Transactional
    public Map<String, Object> importCategoriesCsv(@RequestBody Map<String, Object> body) {
        String csvText = body != null && body.get("csvText") != null ? String.valueOf(body.get("csvText")) : "";
        List<List<String>> rows = parseCsvRows(csvText);
        if (rows.size() < 2) {
            throw new BusinessRuleException("CSV must include a header row and at least one category row.");
        }
        Map<String, Integer> headers = buildHeaderIndexMap(rows.get(0));
        if (!headers.containsKey("categoryname") && !headers.containsKey("name") && !headers.containsKey("category")) {
            throw new BusinessRuleException("CSV header must include 'categoryName' (or 'name' / 'category').");
        }

        int created = 0;
        int updated = 0;
        int skipped = 0;
        List<String> errors = new ArrayList<>();

        for (int i = 1; i < rows.size(); i++) {
            List<String> row = rows.get(i);
            String rawName = firstCell(row, headers, "categoryname", "name", "category");
            if (rawName.isBlank()) {
                skipped++;
                errors.add("Row " + (i + 1) + ": missing categoryName.");
                continue;
            }
            String description = firstCell(row, headers, "description", "desc");
            String statusRaw = firstCell(row, headers, "status");
            String status = statusRaw.isBlank() ? "ACTIVE" : statusRaw.trim().toUpperCase();

            Optional<Category> existingOpt = categoryRepository.findByCategoryNameIgnoreCase(rawName.trim());
            if (existingOpt.isPresent()) {
                Category existing = existingOpt.get();
                if (!description.isBlank()) existing.setDescription(description);
                existing.setStatus(status);
                categoryRepository.save(existing);
                updated++;
            } else {
                Category entity = Category.builder()
                        .categoryName(rawName.trim())
                        .description(description.isBlank() ? null : description)
                        .status(status)
                        .build();
                categoryRepository.save(entity);
                created++;
            }
        }

        return Map.of(
                "created", created,
                "updated", updated,
                "skipped", skipped,
                "errors", errors,
                "categories", categoryService.getAll()
        );
    }

    @PostMapping("/products/import-csv")
    @Transactional
    public Map<String, Object> importProductsCsv(@RequestBody Map<String, Object> body) {
        String csvText = body != null && body.get("csvText") != null ? String.valueOf(body.get("csvText")) : "";
        Long defaultCategoryId = body != null && body.get("defaultCategoryId") != null && !String.valueOf(body.get("defaultCategoryId")).isBlank()
                ? Long.valueOf(String.valueOf(body.get("defaultCategoryId")))
                : null;
        boolean autoVerify = body != null && Boolean.parseBoolean(String.valueOf(body.getOrDefault("autoVerify", true)));

        List<List<String>> rows = parseCsvRows(csvText);
        if (rows.size() < 2) {
            throw new BusinessRuleException("CSV must include a header row and at least one product row.");
        }
        Map<String, Integer> headers = buildHeaderIndexMap(rows.get(0));
        if (!headers.containsKey("productname") && !headers.containsKey("name") && !headers.containsKey("product")) {
            throw new BusinessRuleException("CSV header must include 'productName' (or 'name' / 'product').");
        }

        Category fallbackCategory = defaultCategoryId != null
                ? categoryRepository.findById(defaultCategoryId).orElse(null)
                : null;

        int created = 0;
        int updated = 0;
        int skipped = 0;
        List<String> errors = new ArrayList<>();

        for (int i = 1; i < rows.size(); i++) {
            List<String> row = rows.get(i);
            String productName = firstCell(row, headers, "productname", "name", "product");
            if (productName.isBlank()) {
                skipped++;
                errors.add("Row " + (i + 1) + ": missing productName.");
                continue;
            }

            Category category = resolveCategoryForCsvRow(row, headers, fallbackCategory);
            if (category == null) {
                skipped++;
                errors.add("Row " + (i + 1) + " (" + productName + "): categoryName/categoryId is required.");
                continue;
            }

            String sku = firstCell(row, headers, "sku", "itemcode", "code");
            if (sku.isBlank()) {
                sku = "EPS-CSV-" + Math.abs((productName + "-" + i).hashCode() % 90000 + 10000);
            }
            String brand = firstCell(row, headers, "brand", "vendorbrand");
            String unit = firstCell(row, headers, "unit", "uom");
            if (unit.isBlank()) unit = "PCS";
            String desc = firstCell(row, headers, "description", "specs");
            String priceRaw = firstCell(row, headers, "price", "unitprice", "rate");
            BigDecimal price;
            try {
                price = priceRaw.isBlank() ? BigDecimal.ZERO : new BigDecimal(priceRaw.replaceAll("[^0-9.]", ""));
            } catch (NumberFormatException ex) {
                skipped++;
                errors.add("Row " + (i + 1) + " (" + productName + "): invalid price '" + priceRaw + "'.");
                continue;
            }

            Integer minStock = parseOptionalInt(firstCell(row, headers, "minimumstock", "minstock"), 5);
            Integer maxStock = parseOptionalInt(firstCell(row, headers, "maximumstock", "maxstock"), null);
            Integer reorder = parseOptionalInt(firstCell(row, headers, "reorderlevel", "reorder"), 2);

            String verifiedRaw = firstCell(row, headers, "verified");
            boolean verified = verifiedRaw.isBlank()
                    ? autoVerify
                    : ("true".equalsIgnoreCase(verifiedRaw) || "1".equals(verifiedRaw) || "yes".equalsIgnoreCase(verifiedRaw));

            String statusRaw = firstCell(row, headers, "status");
            String status = !statusRaw.isBlank() ? statusRaw.trim().toUpperCase() : (verified ? "ACTIVE" : "PENDING");

            Supplier supplier = resolveSupplierForCsvRow(row, headers);

            Optional<Product> existingOpt = productRepository.findBySkuIgnoreCase(sku);
            if (existingOpt.isPresent()) {
                Product existing = existingOpt.get();
                existing.setCategory(category);
                if (supplier != null) existing.setSupplier(supplier);
                existing.setProductName(productName);
                if (!brand.isBlank()) existing.setBrand(brand);
                existing.setUnit(unit);
                existing.setPrice(price);
                if (!desc.isBlank()) existing.setDescription(desc);
                if (minStock != null) existing.setMinimumStock(minStock);
                if (maxStock != null) existing.setMaximumStock(maxStock);
                if (reorder != null) existing.setReorderLevel(reorder);
                existing.setVerified(verified);
                existing.setStatus(status);
                productRepository.save(existing);
                updated++;
            } else {
                Product entity = Product.builder()
                        .category(category)
                        .supplier(supplier)
                        .productName(productName)
                        .sku(sku)
                        .brand(brand.isBlank() ? null : brand)
                        .unit(unit)
                        .price(price)
                        .description(desc.isBlank() ? null : desc)
                        .minimumStock(minStock != null ? minStock : 5)
                        .maximumStock(maxStock)
                        .reorderLevel(reorder != null ? reorder : 2)
                        .verified(verified)
                        .status(status)
                        .build();
                productRepository.save(entity);
                created++;
            }
        }

        return Map.of(
                "created", created,
                "updated", updated,
                "skipped", skipped,
                "errors", errors,
                "categories", categoryService.getAll(),
                "products", productService.getAll()
        );
    }

    private Category resolveCategoryForCsvRow(List<String> row, Map<String, Integer> headers, Category fallback) {
        String catIdRaw = firstCell(row, headers, "categoryid");
        if (!catIdRaw.isBlank()) {
            try {
                Long cid = Long.valueOf(catIdRaw.trim());
                Optional<Category> found = categoryRepository.findById(cid);
                if (found.isPresent()) return found.get();
            } catch (NumberFormatException ignored) {
                // fall back to categoryName lookup
            }
        }
        String catName = firstCell(row, headers, "categoryname", "category");
        if (!catName.isBlank()) {
            String trimmed = catName.trim();
            return categoryRepository.findByCategoryNameIgnoreCase(trimmed)
                    .orElseGet(() -> categoryRepository.save(Category.builder()
                            .categoryName(trimmed)
                            .status("ACTIVE")
                            .build()));
        }
        return fallback;
    }

    private Supplier resolveSupplierForCsvRow(List<String> row, Map<String, Integer> headers) {
        String supIdRaw = firstCell(row, headers, "supplierid");
        if (!supIdRaw.isBlank()) {
            try {
                Long sid = Long.valueOf(supIdRaw.trim());
                Optional<Supplier> found = supplierRepository.findById(sid);
                if (found.isPresent()) return found.get();
            } catch (NumberFormatException ignored) {
                // ignore malformed id
            }
        }
        String supName = firstCell(row, headers, "suppliername", "supplier");
        if (!supName.isBlank()) {
            return supplierRepository.findBySupplierNameIgnoreCase(supName.trim()).orElse(null);
        }
        return null;
    }

    private Integer parseOptionalInt(String raw, Integer defaultVal) {
        if (raw == null || raw.isBlank()) return defaultVal;
        try {
            return Integer.valueOf(raw.trim());
        } catch (NumberFormatException ex) {
            return defaultVal;
        }
    }

    private Map<String, Integer> buildHeaderIndexMap(List<String> headerRow) {
        Map<String, Integer> map = new HashMap<>();
        for (int idx = 0; idx < headerRow.size(); idx++) {
            String key = headerRow.get(idx).trim().toLowerCase().replaceAll("[^a-z0-9]", "");
            if (!key.isEmpty()) map.putIfAbsent(key, idx);
        }
        return map;
    }

    private String firstCell(List<String> row, Map<String, Integer> headers, String... keys) {
        for (String key : keys) {
            Integer idx = headers.get(key);
            if (idx != null && idx < row.size()) {
                String val = row.get(idx);
                if (val != null && !val.trim().isEmpty()) {
                    return val.trim();
                }
            }
        }
        return "";
    }

    private List<List<String>> parseCsvRows(String csvText) {
        List<List<String>> rows = new ArrayList<>();
        if (csvText == null || csvText.isBlank()) return rows;
        String clean = csvText.startsWith("\uFEFF") ? csvText.substring(1) : csvText;

        List<String> currentRow = new ArrayList<>();
        StringBuilder currentCell = new StringBuilder();
        boolean inQuotes = false;

        for (int i = 0; i < clean.length(); i++) {
            char ch = clean.charAt(i);
            if (inQuotes) {
                if (ch == '"') {
                    if (i + 1 < clean.length() && clean.charAt(i + 1) == '"') {
                        currentCell.append('"');
                        i++;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    currentCell.append(ch);
                }
            } else if (ch == '"') {
                inQuotes = true;
            } else if (ch == ',') {
                currentRow.add(currentCell.toString());
                currentCell.setLength(0);
            } else if (ch == '\r' || ch == '\n') {
                if (ch == '\r' && i + 1 < clean.length() && clean.charAt(i + 1) == '\n') {
                    i++;
                }
                currentRow.add(currentCell.toString());
                currentCell.setLength(0);
                if (currentRow.stream().anyMatch(c -> !c.trim().isEmpty())) {
                    rows.add(currentRow);
                }
                currentRow = new ArrayList<>();
            } else {
                currentCell.append(ch);
            }
        }
        currentRow.add(currentCell.toString());
        if (currentRow.stream().anyMatch(c -> !c.trim().isEmpty())) {
            rows.add(currentRow);
        }
        return rows;
    }

    private Long resolveAdminId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof EpsPrincipal principal) {
            return principal.userId();
        }
        return null;
    }
}
