-- =====================================================================
-- V47__seed_realistic_workflow_data.sql
-- Seeds primary @company.com accounts and interconnected procurement data
-- matching the 8-role enterprise workflow (PR-2026-0142, PO-2026-0087,
-- GRN-2026-0061, INV-DL-5531, Engineering Q3 ₹30L budget, etc.).
-- =====================================================================

-- 1. System Config defaults
INSERT INTO system_config (config_key, config_value, description) VALUES
    ('threshold.tier1.max', '50000', 'Maximum INR amount for Manager -> Finance (2-stage) approval'),
    ('threshold.tier2.max', '500000', 'Maximum INR amount for Manager -> Finance -> Head without 2nd quotation'),
    ('match.tolerance.pct', '2.0', 'Default three-way invoice match tolerance percentage (±%)'),
    ('sla.approval.hours', '48', 'Default SLA hours per approval stage'),
    ('auth.max_failed_attempts', '5', 'Maximum failed login attempts before automatic lockout')
ON CONFLICT (config_key) DO UPDATE
SET config_value = EXCLUDED.config_value,
    description = EXCLUDED.description;

-- 2. Departments & Cost Centers
UPDATE department SET cost_center = 'CC-ENG-401' WHERE department_code = 'ENG';
UPDATE department SET cost_center = 'CC-FIN-201' WHERE department_code = 'FIN';
UPDATE department SET cost_center = 'CC-PROC-301' WHERE department_code = 'PROC';
UPDATE department SET cost_center = 'CC-IT-101' WHERE department_code = 'IT';
UPDATE department SET cost_center = 'CC-HR-501' WHERE department_code = 'HR';
UPDATE department SET cost_center = 'CC-MKT-601' WHERE department_code = 'MKT';

INSERT INTO cost_center (code, name, department_id, status)
SELECT d.cost_center, d.department_name || ' Cost Center', d.department_id, 'ACTIVE'
FROM department d
WHERE d.cost_center IS NOT NULL
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, department_id = EXCLUDED.department_id;

-- 3. Approval Rules aligned to ₹50,000 / ₹5,00,000 thresholds
DELETE FROM approval_rule WHERE rule_name IN ('Standard Auto/L2 (< 50K)', 'Mid-Value 3-Tier (50K - 5L)', 'High-Value Dual Quote (> 5L)');
INSERT INTO approval_rule (rule_name, rule_type, minimum_amount, maximum_amount, required_approval_level, approver_role, sla_hours, requires_second_quotation, status)
VALUES
    ('Standard Auto/L2 (< 50K)', 'AMOUNT_TIER', 0.00, 49999.99, 2, 'FINANCE', 24, FALSE, 'ACTIVE'),
    ('Mid-Value 3-Tier (50K - 5L)', 'AMOUNT_TIER', 50000.00, 500000.00, 3, 'PROCUREMENT_HEAD', 48, FALSE, 'ACTIVE'),
    ('High-Value Dual Quote (> 5L)', 'AMOUNT_TIER', 500000.01, NULL, 3, 'PROCUREMENT_HEAD', 48, TRUE, 'ACTIVE');

-- 4. Primary @company.com Enterprise Users (PasswordMigrationRunner hashes 'password123' at startup)
INSERT INTO "user" (
    organization_id, department_id, role_id, employee_code,
    first_name, last_name, email, phone, password, designation,
    status, failed_attempts, locked_until, must_change_password, last_login
)
SELECT
    o.organization_id,
    d.department_id,
    r.role_id,
    u.code,
    u.first_name,
    u.last_name,
    u.email,
    u.phone,
    'password123',
    u.designation,
    u.status,
    u.failed_attempts,
    CASE WHEN u.is_locked THEN now() + INTERVAL '2 hours' ELSE NULL END,
    FALSE,
    u.last_login
FROM (VALUES
    ('ENG',  'EMPLOYEE',         'EMP101', 'Ravi',      'Kumar',    'ravi.k@company.com',     '+91-9845000101', 'Senior Software Engineer',      'ACTIVE', 0, FALSE, now() - INTERVAL '45 minutes'),
    ('ENG',  'MANAGER',          'EMP102', 'Anita',     'Rao',      'anita.r@company.com',    '+91-9845000102', 'Engineering Manager',           'ACTIVE', 0, FALSE, now() - INTERVAL '15 minutes'),
    ('FIN',  'FINANCE',          'EMP103', 'Meera',     'Nair',     'meera.f@company.com',    '+91-9845000103', 'Finance Controller (L2)',       'ACTIVE', 0, FALSE, now() - INTERVAL '20 minutes'),
    ('FIN',  'FINANCE',          'EMP104', 'Kiran',     'Deshmukh', 'kiran.f@company.com',    '+91-9845000104', 'Treasury Lead (Payout Confirmer)','ACTIVE', 0, FALSE, now() - INTERVAL '3 hours'),
    ('FIN',  'FINANCE',          'EMP105', 'Suresh',    'Menon',    'suresh.m@company.com',   '+91-9845000105', 'Finance Analyst',               'ACTIVE', 5, TRUE,  now() - INTERVAL '1 day'),
    ('PROC', 'PROCUREMENT_HEAD', 'EMP106', 'Vikram',    'Iyer',     'head@company.com',       '+91-9845000106', 'Head of Procurement',           'ACTIVE', 0, FALSE, now() - INTERVAL '1 hour'),
    ('IT',   'WAREHOUSE',        'EMP107', 'Arjun',     'Patil',    'warehouse@company.com',  '+91-9845000107', 'Warehouse Receiving Lead',      'ACTIVE', 0, FALSE, now() - INTERVAL '2 hours'),
    ('FIN',  'AUDITOR',          'EMP108', 'Priya',     'Menon',    'auditor@company.com',    '+91-9845000108', 'Lead Compliance Auditor',       'ACTIVE', 0, FALSE, now() - INTERVAL '30 minutes'),
    ('PROC', 'ADMIN',            'ADM101', 'Siddharth', 'Sharma',   'admin@company.com',      '+91-9845000109', 'Platform Administrator',        'ACTIVE', 0, FALSE, now() - INTERVAL '10 minutes')
) AS u(dept_code, role_name, code, first_name, last_name, email, phone, designation, status, failed_attempts, is_locked, last_login)
CROSS JOIN (SELECT organization_id FROM organization WHERE organization_code = 'ABC001' ORDER BY organization_id LIMIT 1) o
JOIN role r ON r.role_name = u.role_name
JOIN department d ON d.department_code = u.dept_code AND d.organization_id = o.organization_id
ON CONFLICT (email) DO UPDATE
SET department_id = EXCLUDED.department_id,
    role_id = EXCLUDED.role_id,
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    password = EXCLUDED.password,
    designation = EXCLUDED.designation,
    status = 'ACTIVE',
    failed_attempts = EXCLUDED.failed_attempts,
    locked_until = EXCLUDED.locked_until,
    must_change_password = FALSE,
    last_login = COALESCE("user".last_login, EXCLUDED.last_login),
    updated_at = now();

-- Assign Engineering Manager Anita Rao to ENG department and Ravi Kumar
UPDATE department
SET manager_id = (SELECT user_id FROM "user" WHERE email = 'anita.r@company.com')
WHERE department_code = 'ENG';

UPDATE "user"
SET manager_id = (SELECT user_id FROM "user" WHERE email = 'anita.r@company.com')
WHERE email = 'ravi.k@company.com';

-- 5. Engineering Q3 Budget: Allocated 30,00,000 | Utilized 14,20,000 (+ Reserved 3,10,000 => Available 12,70,000)
UPDATE budget b
SET allocated_amount = 3000000.00,
    utilized_amount = 1420000.00,
    quarter = 'Q3',
    fiscal_year = '2026',
    status = 'ACTIVE',
    updated_at = now()
FROM department d
WHERE b.department_id = d.department_id AND d.department_code = 'ENG';

INSERT INTO budget (department_id, fiscal_year, quarter, allocated_amount, utilized_amount, status)
SELECT d.department_id, '2026', 'Q3', 3000000.00, 1420000.00, 'ACTIVE'
FROM department d
WHERE d.department_code = 'ENG'
  AND NOT EXISTS (SELECT 1 FROM budget b WHERE b.department_id = d.department_id);

-- 6. Suppliers: Dell Partner A, Vendor B (Ingram Micro), and Blacklisted supplier
UPDATE supplier
SET on_time_delivery_pct = 97.40, rejection_rate_pct = 1.20, blacklisted = FALSE, password = COALESCE(NULLIF(password, ''), 'supplier123'), status = 'ACTIVE'
WHERE supplier_code = 'SUP-DELL';

INSERT INTO supplier (supplier_name, supplier_code, email, password, phone, gst_number, address, city, state, country, rating, status, on_time_delivery_pct, rejection_rate_pct, blacklisted)
SELECT 'Ingram Micro India', 'SUP-INGRAM', 'sales@ingram.eps', 'supplier123', '+91-80-4110-9900', '29AABCI1122K1Z4', 'Outer Ring Road', 'Bengaluru', 'Karnataka', 'India', 4.50, 'ACTIVE', 92.80, 3.40, FALSE
WHERE NOT EXISTS (SELECT 1 FROM supplier WHERE email = 'sales@ingram.eps');

INSERT INTO supplier (supplier_name, supplier_code, email, password, phone, gst_number, address, city, state, country, rating, status, on_time_delivery_pct, rejection_rate_pct, blacklisted, blacklist_reason)
SELECT 'Apex Unverified Supplies', 'SUP-APEX-BLK', 'sales@apex-bad.eps', 'supplier123', '+91-44-2200-1122', '33AABCA0000X1Z9', 'Industrial Estate', 'Chennai', 'Tamil Nadu', 'India', 2.40, 'INACTIVE', 68.00, 14.50, TRUE, 'Repeated short-shipments and unverified GST compliance'
WHERE NOT EXISTS (SELECT 1 FROM supplier WHERE email = 'sales@apex-bad.eps');

-- 7. Dell Latitude 5440 priced at ₹78,000 + vendor comparison quotes
UPDATE product
SET price = 78000.00,
    verified = TRUE,
    status = 'ACTIVE',
    supplier_id = (SELECT supplier_id FROM supplier WHERE supplier_code = 'SUP-DELL' LIMIT 1),
    description = '14-inch Enterprise Laptop, Intel Core Ultra 5, 16GB RAM, 512GB NVMe SSD'
WHERE sku = 'DELL-LAT-5440';

INSERT INTO vendor_quote (product_id, supplier_id, unit_price, lead_time_days, notes, is_preferred)
SELECT p.product_id, s.supplier_id, 78000.00, 5, 'Dell Partner A Rate Card (3-Year ProSupport)', TRUE
FROM product p, supplier s
WHERE p.sku = 'DELL-LAT-5440' AND s.supplier_code = 'SUP-DELL'
  AND NOT EXISTS (SELECT 1 FROM vendor_quote vq WHERE vq.product_id = p.product_id AND vq.supplier_id = s.supplier_id);

INSERT INTO vendor_quote (product_id, supplier_id, unit_price, lead_time_days, notes, is_preferred)
SELECT p.product_id, s.supplier_id, 81500.00, 7, 'Vendor B Standard Commercial Quote', FALSE
FROM product p, supplier s
WHERE p.sku = 'DELL-LAT-5440' AND s.supplier_code = 'SUP-INGRAM'
  AND NOT EXISTS (SELECT 1 FROM vendor_quote vq WHERE vq.product_id = p.product_id AND vq.supplier_id = s.supplier_id);

-- 8. Interconnected Requisitions for Ravi Kumar (Draft: 1, Pending/InReview: 3, Approved: 5, Rejected: 1)
-- 8a. PR-2026-0142 (Engineering 10 x Dell Latitude 5440 = ₹9,20,400 incl 18% GST) - Stage 1 Manager Review
INSERT INTO purchase_request (request_number, requested_by, department_id, cost_center, request_date, required_date, priority, urgency, status, current_stage, sla_due_at, is_draft, tax_amount, total_amount, justification, remarks, quotation_file_key, quotation_file_name, second_quotation_key, second_quotation_name)
SELECT 'PR-2026-0142', u.user_id, d.department_id, 'CC-ENG-401', DATE '2026-12-16', DATE '2026-12-28', 'HIGH', 'HIGH', 'PENDING_APPROVAL', 1, now() + INTERVAL '48 hours', FALSE, 140400.00, 920400.00,
       'New hires joining Jan 2027',
       'Laptops: Dell Latitude 5440 (10 units) — New hires joining Jan 2027',
       'quotations/PR-2026-0142/dell-partner-a-quote.pdf', 'dell-partner-a-quote.pdf',
       'quotations/PR-2026-0142/vendor-b-ingram-quote.pdf', 'vendor-b-ingram-quote.pdf'
FROM "user" u JOIN department d ON d.department_code = 'ENG'
WHERE u.email = 'ravi.k@company.com'
  AND NOT EXISTS (SELECT 1 FROM purchase_request WHERE request_number = 'PR-2026-0142');

INSERT INTO purchase_request_item (request_id, product_id, quantity, estimated_price, remarks)
SELECT pr.request_id, p.product_id, 10, 78000.00, 'Dell Latitude 5440 × 10 @ ₹78,000 (+18% GST = ₹9,20,400)'
FROM purchase_request pr, product p
WHERE pr.request_number = 'PR-2026-0142' AND p.sku = 'DELL-LAT-5440'
  AND NOT EXISTS (SELECT 1 FROM purchase_request_item pri WHERE pri.request_id = pr.request_id);

-- 8b. PR-2026-0141 (Pending Stage 2 Finance Review: ₹2,83,200)
INSERT INTO purchase_request (request_number, requested_by, department_id, cost_center, request_date, required_date, priority, urgency, status, current_stage, sla_due_at, is_draft, tax_amount, total_amount, justification, remarks, quotation_file_key, quotation_file_name)
SELECT 'PR-2026-0141', u.user_id, d.department_id, 'CC-ENG-401', DATE '2026-12-15', DATE '2026-12-30', 'NORMAL', 'NORMAL', 'IN_REVIEW', 2, now() + INTERVAL '18 hours', FALSE, 43200.00, 283200.00,
       'Workstation displays for QA & backend squads',
       'Monitors: 10 × 27-inch Workstations Displays for Engineering',
       'quotations/PR-2026-0141/monitor-quote.pdf', 'monitor-quote.pdf'
FROM "user" u JOIN department d ON d.department_code = 'ENG'
WHERE u.email = 'ravi.k@company.com'
  AND NOT EXISTS (SELECT 1 FROM purchase_request WHERE request_number = 'PR-2026-0141');

INSERT INTO purchase_request_item (request_id, product_id, quantity, estimated_price, remarks)
SELECT pr.request_id, p.product_id, 10, 24000.00, '10 × Display Unit'
FROM purchase_request pr, (SELECT product_id FROM product ORDER BY product_id LIMIT 1) p
WHERE pr.request_number = 'PR-2026-0141'
  AND NOT EXISTS (SELECT 1 FROM purchase_request_item pri WHERE pri.request_id = pr.request_id);

INSERT INTO approval_history (request_id, approved_by, approval_level, status, comments, approved_at)
SELECT pr.request_id, u.user_id, 1, 'APPROVED', 'Approved for Engineering Q3 squad expansion', now() - INTERVAL '1 day'
FROM purchase_request pr, "user" u
WHERE pr.request_number = 'PR-2026-0141' AND u.email = 'anita.r@company.com'
  AND NOT EXISTS (SELECT 1 FROM approval_history ah WHERE ah.request_id = pr.request_id AND ah.approval_level = 1);

-- 8c. PR-2026-0139 (Pending Stage 3 Procurement Head Review, ₹3,10,000 reserved on Engineering budget!)
INSERT INTO purchase_request (request_number, requested_by, department_id, cost_center, request_date, required_date, priority, urgency, status, current_stage, sla_due_at, is_draft, tax_amount, total_amount, justification, remarks, quotation_file_key, quotation_file_name)
SELECT 'PR-2026-0139', u.user_id, d.department_id, 'CC-ENG-401', DATE '2026-12-13', DATE '2026-12-29', 'HIGH', 'HIGH', 'IN_REVIEW', 3, now() - INTERVAL '4 hours', FALSE, 47288.14, 310000.00,
       'CI/CD build servers & docking upgrades',
       'Hardware: Engineering CI/CD workstation & docking refresh',
       'quotations/PR-2026-0139/hardware-quote.pdf', 'hardware-quote.pdf'
FROM "user" u JOIN department d ON d.department_code = 'ENG'
WHERE u.email = 'ravi.k@company.com'
  AND NOT EXISTS (SELECT 1 FROM purchase_request WHERE request_number = 'PR-2026-0139');

INSERT INTO purchase_request_item (request_id, product_id, quantity, estimated_price, remarks)
SELECT pr.request_id, p.product_id, 4, 65677.97, 'Engineering build station kit'
FROM purchase_request pr, product p
WHERE pr.request_number = 'PR-2026-0139' AND p.sku = 'DELL-LAT-5440'
  AND NOT EXISTS (SELECT 1 FROM purchase_request_item pri WHERE pri.request_id = pr.request_id);

INSERT INTO approval_history (request_id, approved_by, approval_level, status, comments, approved_at)
SELECT pr.request_id, u.user_id, 1, 'APPROVED', 'L1 approved: urgent build capacity', now() - INTERVAL '3 days'
FROM purchase_request pr, "user" u
WHERE pr.request_number = 'PR-2026-0139' AND u.email = 'anita.r@company.com'
  AND NOT EXISTS (SELECT 1 FROM approval_history ah WHERE ah.request_id = pr.request_id AND ah.approval_level = 1);

INSERT INTO approval_history (request_id, approved_by, approval_level, status, comments, approved_at)
SELECT pr.request_id, u.user_id, 2, 'APPROVED', 'L2 approved & ₹3,10,000 reserved from Engineering Q3 budget', now() - INTERVAL '2 days'
FROM purchase_request pr, "user" u
WHERE pr.request_number = 'PR-2026-0139' AND u.email = 'meera.f@company.com'
  AND NOT EXISTS (SELECT 1 FROM approval_history ah WHERE ah.request_id = pr.request_id AND ah.approval_level = 2);

-- Reserve exact ₹3,10,000 on Engineering Q3 Budget so Available = ₹30,00,000 - ₹14,20,000 - ₹3,10,000 = ₹12,70,000!
INSERT INTO budget_reservation (budget_id, request_id, amount, status)
SELECT b.budget_id, pr.request_id, 310000.00, 'RESERVED'
FROM budget b
JOIN department d ON d.department_id = b.department_id AND d.department_code = 'ENG'
JOIN purchase_request pr ON pr.request_number = 'PR-2026-0139'
WHERE NOT EXISTS (SELECT 1 FROM budget_reservation br WHERE br.request_id = pr.request_id);

-- 8d. PR-2026-0140 (IT Dept Stage 3 > ₹5L with 2 quotes for Procurement Head high-value demonstration)
INSERT INTO purchase_request (request_number, requested_by, department_id, cost_center, request_date, required_date, priority, urgency, status, current_stage, sla_due_at, is_draft, tax_amount, total_amount, justification, remarks, quotation_file_key, quotation_file_name, second_quotation_key, second_quotation_name)
SELECT 'PR-2026-0140', u.user_id, d.department_id, 'CC-IT-101', DATE '2026-12-14', DATE '2026-12-31', 'HIGH', 'HIGH', 'IN_REVIEW', 3, now() - INTERVAL '6 hours', FALSE, 140400.00, 920400.00,
       'Infrastructure security laptop refresh (>₹5L dual quote)',
       'Laptops: 10 × Dell Latitude 5440 for Security Operations',
       'quotations/PR-2026-0140/dell-quote.pdf', 'dell-quote.pdf',
       'quotations/PR-2026-0140/ingram-quote.pdf', 'ingram-quote.pdf'
FROM "user" u JOIN department d ON d.department_code = 'IT'
WHERE u.email = 'warehouse@company.com'
  AND NOT EXISTS (SELECT 1 FROM purchase_request WHERE request_number = 'PR-2026-0140');

INSERT INTO purchase_request_item (request_id, product_id, quantity, estimated_price, remarks)
SELECT pr.request_id, p.product_id, 10, 78000.00, 'Dell Latitude 5440 × 10 (Dual quotation verified)'
FROM purchase_request pr, product p
WHERE pr.request_number = 'PR-2026-0140' AND p.sku = 'DELL-LAT-5440'
  AND NOT EXISTS (SELECT 1 FROM purchase_request_item pri WHERE pri.request_id = pr.request_id);

INSERT INTO approval_history (request_id, approved_by, approval_level, status, comments, approved_at)
SELECT pr.request_id, u.user_id, 1, 'APPROVED', 'Security refresh justified', now() - INTERVAL '52 hours'
FROM purchase_request pr, "user" u
WHERE pr.request_number = 'PR-2026-0140' AND u.email = 'anita.r@company.com'
  AND NOT EXISTS (SELECT 1 FROM approval_history ah WHERE ah.request_id = pr.request_id AND ah.approval_level = 1);

INSERT INTO approval_history (request_id, approved_by, approval_level, status, comments, approved_at)
SELECT pr.request_id, u.user_id, 2, 'APPROVED', 'IT Q3 budget verified and reserved', now() - INTERVAL '30 hours'
FROM purchase_request pr, "user" u
WHERE pr.request_number = 'PR-2026-0140' AND u.email = 'meera.f@company.com'
  AND NOT EXISTS (SELECT 1 FROM approval_history ah WHERE ah.request_id = pr.request_id AND ah.approval_level = 2);

-- 8e. PR-2026-0148 (Draft 1 for Ravi)
INSERT INTO purchase_request (request_number, requested_by, department_id, cost_center, request_date, required_date, priority, urgency, status, current_stage, is_draft, tax_amount, total_amount, justification, remarks)
SELECT 'PR-2026-0148', u.user_id, d.department_id, 'CC-ENG-401', DATE '2026-12-16', DATE '2027-01-10', 'NORMAL', 'NORMAL', 'DRAFT', 1, TRUE, 6660.00, 43660.00,
       'Seating for new Bengaluru pod',
       'Furniture: 2 × Ergonomic Office Chairs (Draft)'
FROM "user" u JOIN department d ON d.department_code = 'ENG'
WHERE u.email = 'ravi.k@company.com'
  AND NOT EXISTS (SELECT 1 FROM purchase_request WHERE request_number = 'PR-2026-0148');

INSERT INTO purchase_request_item (request_id, product_id, quantity, estimated_price, remarks)
SELECT pr.request_id, p.product_id, 2, 18500.00, 'Ergonomic Office Chair × 2'
FROM purchase_request pr, (SELECT product_id FROM product ORDER BY product_id DESC LIMIT 1) p
WHERE pr.request_number = 'PR-2026-0148'
  AND NOT EXISTS (SELECT 1 FROM purchase_request_item pri WHERE pri.request_id = pr.request_id);

-- 8f. PR-2026-0136 (Rejected 1 for Ravi with Manager comment for Edit & Resubmit)
INSERT INTO purchase_request (request_number, requested_by, department_id, cost_center, request_date, required_date, priority, urgency, status, current_stage, is_draft, tax_amount, total_amount, justification, remarks, changes_requested_note)
SELECT 'PR-2026-0136', u.user_id, d.department_id, 'CC-ENG-401', DATE '2026-12-10', DATE '2026-12-22', 'NORMAL', 'NORMAL', 'REJECTED', 1, FALSE, 70146.00, 459846.00,
       'MacBooks for mobile builds',
       'Laptops: 3 × MacBook Air 15-inch',
       'Please switch to standard Dell Latitude 5440 profile or attach Engineering VP exception.'
FROM "user" u JOIN department d ON d.department_code = 'ENG'
WHERE u.email = 'ravi.k@company.com'
  AND NOT EXISTS (SELECT 1 FROM purchase_request WHERE request_number = 'PR-2026-0136');

INSERT INTO purchase_request_item (request_id, product_id, quantity, estimated_price, remarks)
SELECT pr.request_id, p.product_id, 3, 129900.00, 'MacBook Air 15-inch × 3'
FROM purchase_request pr, (SELECT product_id FROM product ORDER BY product_id LIMIT 1) p
WHERE pr.request_number = 'PR-2026-0136'
  AND NOT EXISTS (SELECT 1 FROM purchase_request_item pri WHERE pri.request_id = pr.request_id);

INSERT INTO approval_history (request_id, approved_by, approval_level, status, comments, approved_at)
SELECT pr.request_id, u.user_id, 1, 'REJECTED', 'Please switch to standard Dell Latitude 5440 profile or attach Engineering VP exception.', now() - INTERVAL '4 days'
FROM purchase_request pr, "user" u
WHERE pr.request_number = 'PR-2026-0136' AND u.email = 'anita.r@company.com'
  AND NOT EXISTS (SELECT 1 FROM approval_history ah WHERE ah.request_id = pr.request_id AND ah.approval_level = 1);

INSERT INTO requisition_comment (request_id, author_id, author_name, author_role, body, created_at)
SELECT pr.request_id, u.user_id, 'Anita Rao', 'MANAGER', 'Please switch to standard Dell Latitude 5440 profile or attach Engineering VP exception.', now() - INTERVAL '4 days'
FROM purchase_request pr, "user" u
WHERE pr.request_number = 'PR-2026-0136' AND u.email = 'anita.r@company.com'
  AND NOT EXISTS (SELECT 1 FROM requisition_comment rc WHERE rc.request_id = pr.request_id);

-- 8g. Five Approved PRs for Ravi Kumar (PR-2026-0135, 0134, 0133, 0132, 0131)
INSERT INTO purchase_request (request_number, requested_by, department_id, cost_center, request_date, required_date, priority, urgency, status, current_stage, is_draft, tax_amount, total_amount, justification, remarks, quotation_file_key, quotation_file_name, second_quotation_key, second_quotation_name)
SELECT v.req_no, u.user_id, d.department_id, 'CC-ENG-401', v.req_date, v.req_date + INTERVAL '12 days', 'HIGH', 'HIGH', 'APPROVED', 3, FALSE, v.tax_amt, v.tot_amt, v.justif, v.remarks,
       'quotations/' || v.req_no || '/quote1.pdf', 'quote1.pdf',
       CASE WHEN v.tot_amt > 500000 THEN 'quotations/' || v.req_no || '/quote2.pdf' ELSE NULL END,
       CASE WHEN v.tot_amt > 500000 THEN 'quote2.pdf' ELSE NULL END
FROM (VALUES
    ('PR-2026-0135', DATE '2026-12-08', 140400.00, 920400.00, 'Batch 1 Q4 Engineer Onboarding Laptops', 'Laptops: Dell Latitude 5440 (10 units) — Batch 1'),
    ('PR-2026-0134', DATE '2026-12-06', 140400.00, 920400.00, 'Platform Engineering Laptop Refresh', 'Laptops: Dell Latitude 5440 (10 units) — Refresh'),
    ('PR-2026-0133', DATE '2026-12-04', 140400.00, 920400.00, 'DevOps & SRE Engineering Laptops', 'Laptops: Dell Latitude 5440 (10 units) — SRE'),
    ('PR-2026-0132', DATE '2026-11-28', 33210.00, 217710.00, 'Annual Microsoft 365 E5 Enterprise Licenses', 'Software: Microsoft 365 E5 (10 seats)'),
    ('PR-2026-0131', DATE '2026-11-20', 12960.00, 84960.00, 'Ergonomic Seating for Engineering Pod B', 'Furniture: 4 × Ergonomic Office Chairs')
) AS v(req_no, req_date, tax_amt, tot_amt, justif, remarks)
JOIN "user" u ON u.email = 'ravi.k@company.com'
JOIN department d ON d.department_code = 'ENG'
WHERE NOT EXISTS (SELECT 1 FROM purchase_request pr WHERE pr.request_number = v.req_no);

INSERT INTO purchase_request_item (request_id, product_id, quantity, estimated_price, remarks)
SELECT pr.request_id, p.product_id,
       CASE WHEN pr.request_number IN ('PR-2026-0135','PR-2026-0134','PR-2026-0133') THEN 10 WHEN pr.request_number = 'PR-2026-0132' THEN 10 ELSE 4 END,
       CASE WHEN pr.request_number IN ('PR-2026-0135','PR-2026-0134','PR-2026-0133') THEN 78000.00 WHEN pr.request_number = 'PR-2026-0132' THEN 18450.00 ELSE 18000.00 END,
       pr.remarks
FROM purchase_request pr, product p
WHERE pr.request_number IN ('PR-2026-0135','PR-2026-0134','PR-2026-0133','PR-2026-0132','PR-2026-0131')
  AND p.sku = 'DELL-LAT-5440'
  AND NOT EXISTS (SELECT 1 FROM purchase_request_item pri WHERE pri.request_id = pr.request_id);

-- Approval histories for PR-2026-0135 (full 3-stage trail including SLA breach flag on PR-2026-0134)
INSERT INTO approval_history (request_id, approved_by, approval_level, status, comments, approved_at)
SELECT pr.request_id, u.user_id, lvl.lvl, 'APPROVED', lvl.cmt, pr.request_date + lvl.offset_time
FROM purchase_request pr
CROSS JOIN (VALUES
    (1, 'anita.r@company.com', 'L1 approved by Manager Anita Rao', INTERVAL '2 hours'),
    (2, 'meera.f@company.com', 'L2 approved & ₹9,20,400 reserved by Finance Meera Nair', INTERVAL '5 hours'),
    (3, 'head@company.com', 'L3 executive sign-off & PO issued by Procurement Head', INTERVAL '1 day')
) AS lvl(lvl, email, cmt, offset_time)
JOIN "user" u ON u.email = lvl.email
WHERE pr.request_number IN ('PR-2026-0135','PR-2026-0134','PR-2026-0133','PR-2026-0132','PR-2026-0131')
  AND NOT EXISTS (SELECT 1 FROM approval_history ah WHERE ah.request_id = pr.request_id AND ah.approval_level = lvl.lvl);

-- 9. Purchase Orders (PO-2026-0087, 0088, 0089, 0090, 0085, 0084)
INSERT INTO purchase_order (po_number, supplier_id, request_id, requested_by, order_date, expected_delivery_date, total_amount, tax_amount, discount, grand_total, status, payment_terms, supplier_response_status, version)
SELECT v.po_no, s.supplier_id, pr.request_id, u.user_id, v.ord_date, v.eta_date, v.tot, v.tax, 0, v.grand, v.status, 'Net 30', v.sup_resp, 0
FROM (VALUES
    ('PO-2026-0087', 'SUP-DELL', 'PR-2026-0135', DATE '2026-12-17', DATE '2026-12-28', 780000.00, 140400.00, 920400.00, 'APPROVED', 'ACCEPTED'),
    ('PO-2026-0088', 'SUP-DELL', 'PR-2026-0134', DATE '2026-12-12', DATE '2026-12-24', 780000.00, 140400.00, 920400.00, 'APPROVED', 'ACCEPTED'),
    ('PO-2026-0089', 'SUP-DELL', 'PR-2026-0133', DATE '2026-12-10', DATE '2026-12-23', 780000.00, 140400.00, 920400.00, 'PARTIALLY_RECEIVED', 'ACCEPTED'),
    ('PO-2026-0090', 'SUP-DELL', 'PR-2026-0135', DATE '2026-12-16', DATE '2026-12-28', 780000.00, 140400.00, 920400.00, 'SUBMITTED', 'PENDING'),
    ('PO-2026-0085', 'SUP-MICROSOFT', 'PR-2026-0132', DATE '2026-12-01', DATE '2026-12-05', 184500.00, 33210.00, 217710.00, 'PAID', 'ACCEPTED'),
    ('PO-2026-0084', 'SUP-DELL', 'PR-2026-0131', DATE '2026-11-24', DATE '2026-12-02', 72000.00, 12960.00, 84960.00, 'PAID', 'ACCEPTED')
) AS v(po_no, sup_code, req_no, ord_date, eta_date, tot, tax, grand, status, sup_resp)
JOIN supplier s ON s.supplier_code = v.sup_code
JOIN purchase_request pr ON pr.request_number = v.req_no
JOIN "user" u ON u.email = 'ravi.k@company.com'
WHERE NOT EXISTS (SELECT 1 FROM purchase_order po WHERE po.po_number = v.po_no);

INSERT INTO purchase_order_item (po_id, product_id, quantity, unit_price, tax, discount, subtotal)
SELECT po.po_id, p.product_id, 10, 78000.00, 140400.00, 0.00, 780000.00
FROM purchase_order po, product p
WHERE po.po_number IN ('PO-2026-0087', 'PO-2026-0088', 'PO-2026-0089', 'PO-2026-0090')
  AND p.sku = 'DELL-LAT-5440'
  AND NOT EXISTS (SELECT 1 FROM purchase_order_item poi WHERE poi.po_id = po.po_id);

-- Package tracking (BD-77821 for PO-2026-0087)
INSERT INTO package_tracking (po_id, status, tracking_number, carrier_name, location, eta, actual_arrival_at, note)
SELECT po.po_id, 'DELIVERED', 'BD-77821', 'BlueDart Express', 'Bengaluru Engineering Hub', TIMESTAMP '2026-12-27 11:30:00', TIMESTAMP '2026-12-27 11:15:00', 'Delivered 10 × Dell Latitude 5440 (BD-77821)'
FROM purchase_order po
WHERE po.po_number = 'PO-2026-0087'
  AND NOT EXISTS (SELECT 1 FROM package_tracking pt WHERE pt.po_id = po.po_id);

INSERT INTO package_tracking (po_id, status, tracking_number, carrier_name, location, eta, note)
SELECT po.po_id, 'IN_TRANSIT', 'BD-77855', 'BlueDart Express', 'Electronic City Hub', TIMESTAMP '2026-12-28 14:00:00', 'Dispatched from Dell fulfillment center'
FROM purchase_order po
WHERE po.po_number = 'PO-2026-0090'
  AND NOT EXISTS (SELECT 1 FROM package_tracking pt WHERE pt.po_id = po.po_id);

-- 10. Goods Receipt Notes (GRN-2026-0061 = 10/10, GRN-2026-0062 = 10/10, GRN-2026-0063 = 8/10 partial)
INSERT INTO goods_receipt (grn_number, po_id, received_by, received_date, ordered_quantity, received_quantity, damaged_quantity, remarks, status)
SELECT v.grn_no, po.po_id, u.user_id, v.rec_date, v.ord_qty, v.rec_qty, v.dmg_qty, v.rem, v.st
FROM (VALUES
    ('GRN-2026-0061', 'PO-2026-0087', DATE '2026-12-27', 10, 10, 0, 'All 10 Dell Latitude 5440 units verified intact', 'RECEIVED'),
    ('GRN-2026-0062', 'PO-2026-0088', DATE '2026-12-24', 10, 10, 0, '10 units received at Bengaluru dock', 'RECEIVED'),
    ('GRN-2026-0063', 'PO-2026-0089', DATE '2026-12-23', 10, 8,  0, 'Partial receipt: 8 of 10 delivered; 2 backordered', 'PARTIALLY_RECEIVED')
) AS v(grn_no, po_no, rec_date, ord_qty, rec_qty, dmg_qty, rem, st)
JOIN purchase_order po ON po.po_number = v.po_no
JOIN "user" u ON u.email = 'warehouse@company.com'
WHERE NOT EXISTS (SELECT 1 FROM goods_receipt gr WHERE gr.grn_number = v.grn_no);

INSERT INTO goods_receipt_item (grn_id, product_id, ordered_quantity, received_quantity, accepted_quantity, rejected_quantity)
SELECT gr.grn_id, p.product_id, gr.ordered_quantity, gr.received_quantity, gr.received_quantity - gr.damaged_quantity, gr.damaged_quantity
FROM goods_receipt gr, product p
WHERE gr.grn_number IN ('GRN-2026-0061', 'GRN-2026-0062', 'GRN-2026-0063')
  AND p.sku = 'DELL-LAT-5440'
  AND NOT EXISTS (SELECT 1 FROM goods_receipt_item gri WHERE gri.grn_id = gr.grn_id);

-- 11. Invoices (Auto-matched 0.50%, Flagged 3.22% mismatch, Qty mismatch, and Paid w/ override audit)
INSERT INTO invoice (supplier_id, po_id, invoice_number, invoice_date, subtotal, tax, discount, total_amount, status, match_status, variance_amount, tolerance_pct, match_notes, qty_ordered, qty_received, qty_invoiced, pdf_file_key, pdf_file_name, override_reason, overridden_by, overridden_at)
SELECT s.supplier_id, po.po_id, v.inv_no, v.inv_date, v.sub, v.tax, 0, v.tot, v.st, v.m_st, v.var_amt, 2.00, v.notes, v.qo, v.qr, v.qi,
       'invoices/' || v.inv_no || '.pdf', v.inv_no || '.pdf', v.ovr_reason, ovr_u.user_id,
       CASE WHEN v.ovr_reason IS NOT NULL THEN now() - INTERVAL '3 days' ELSE NULL END
FROM (VALUES
    ('INV-DL-5531', 'PO-2026-0087', 'SUP-DELL', DATE '2026-12-27', 783898.31, 141101.69, 925000.00, 'PENDING', 'MATCHED', 4600.00, 'Auto-Matched (0.50% variance within ±2% tolerance) → Ready for Payment', 10, 10, 10, NULL),
    ('INV-DL-5538', 'PO-2026-0088', 'SUP-DELL', DATE '2026-12-24', 805084.75, 144915.25, 950000.00, 'PENDING', 'VARIANCE', 29600.00, 'Flagged: Mismatch (+3.22% exceeds ±2% tolerance). Dispute or override with reason.', 10, 10, 10, NULL),
    ('INV-DL-5540', 'PO-2026-0089', 'SUP-DELL', DATE '2026-12-23', 780000.00, 140400.00, 920400.00, 'PENDING', 'QTY_MISMATCH', 0.00, 'Quantity Mismatch: GRN received 8 units but invoice bills 10 units. Payment blocked.', 10, 8, 10, NULL),
    ('INV-MS-5510', 'PO-2026-0085', 'SUP-MICROSOFT', DATE '2026-12-05', 184500.00, 33210.00, 217710.00, 'PAID', 'OVERRIDDEN', 5200.00, 'Approved with override reason: Annual enterprise support add-on fee.', 10, 10, 10, 'Approved annual enterprise support add-on per Procurement Head sign-off'),
    ('INV-DL-5499', 'PO-2026-0084', 'SUP-DELL', DATE '2026-12-02', 72000.00, 12960.00, 84960.00, 'PAID', 'OVERRIDDEN', 2100.00, 'Approved with override reason: White-glove floor installation charge.', 4, 4, 4, 'Approved delivery & ergonomic assembly surcharge')
) AS v(inv_no, po_no, sup_code, inv_date, sub, tax, tot, st, m_st, var_amt, notes, qo, qr, qi, ovr_reason)
JOIN purchase_order po ON po.po_number = v.po_no
JOIN supplier s ON s.supplier_code = v.sup_code
LEFT JOIN "user" ovr_u ON ovr_u.email = 'meera.f@company.com'
WHERE NOT EXISTS (SELECT 1 FROM invoice i WHERE i.invoice_number = v.inv_no);

-- 12. Dual-Control Payments (Meera initiated, Kiran confirmed) for Auditor Payment Review
INSERT INTO payment (invoice_id, payment_reference, payment_method, payment_date, amount, payment_status, remarks, initiated_by, confirmed_by)
SELECT i.invoice_id, v.ref, v.meth, v.pdate, i.total_amount, 'PAID', v.rem, init_u.user_id, conf_u.user_id
FROM (VALUES
    ('INV-MS-5510', 'PAY-NEFT-20261206-01', 'NET_BANKING', DATE '2026-12-06', 'Dual-control settlement: Initiated by Meera Nair, Confirmed by Kiran Deshmukh'),
    ('INV-DL-5499', 'PAY-UPI-20261203-02', 'UPI', DATE '2026-12-03', 'Dual-control settlement: Initiated by Kiran Deshmukh, Confirmed by Meera Nair')
) AS v(inv_no, ref, meth, pdate, rem)
JOIN invoice i ON i.invoice_number = v.inv_no
JOIN "user" init_u ON init_u.email = CASE WHEN v.inv_no = 'INV-MS-5510' THEN 'meera.f@company.com' ELSE 'kiran.f@company.com' END
JOIN "user" conf_u ON conf_u.email = CASE WHEN v.inv_no = 'INV-MS-5510' THEN 'kiran.f@company.com' ELSE 'meera.f@company.com' END
WHERE NOT EXISTS (SELECT 1 FROM payment p WHERE p.payment_reference = v.ref);

-- 13. Login attempt log (suresh.m@company.com 5 failed attempts + successful logins + suspicious IP pattern)
INSERT INTO login_attempt_log (email, user_id, ip_address, success, reason, attempted_at)
SELECT v.email, u.user_id, v.ip, v.ok, v.reason, v.ts
FROM (VALUES
    ('suresh.m@company.com', '103.21.45.88', FALSE, 'Wrong password (1/5)', now() - INTERVAL '3 hours'),
    ('suresh.m@company.com', '103.21.45.88', FALSE, 'Wrong password (2/5)', now() - INTERVAL '2 hours 58 minutes'),
    ('suresh.m@company.com', '103.21.45.88', FALSE, 'Wrong password (3/5)', now() - INTERVAL '2 hours 56 minutes'),
    ('suresh.m@company.com', '103.21.45.88', FALSE, 'Wrong password (4/5)', now() - INTERVAL '2 hours 55 minutes'),
    ('suresh.m@company.com', '103.21.45.88', FALSE, 'Wrong password (5/5, locked)', now() - INTERVAL '2 hours 54 minutes'),
    ('ravi.k@company.com',   '49.36.112.14', TRUE,  'Login Successful', now() - INTERVAL '45 minutes'),
    ('anita.r@company.com',  '49.36.112.19', TRUE,  'Login Successful', now() - INTERVAL '15 minutes'),
    ('meera.f@company.com',  '49.36.112.22', TRUE,  'Login Successful', now() - INTERVAL '20 minutes'),
    ('unknown1@company.com', '185.220.101.4', FALSE, 'Invalid email or password.', now() - INTERVAL '1 hour 10 minutes'),
    ('unknown2@company.com', '185.220.101.4', FALSE, 'Invalid email or password.', now() - INTERVAL '1 hour 9 minutes'),
    ('admin@company.com',    '185.220.101.4', FALSE, 'Wrong password from untrusted IP', now() - INTERVAL '1 hour 8 minutes')
) AS v(email, ip, ok, reason, ts)
LEFT JOIN "user" u ON lower(u.email) = lower(v.email)
WHERE NOT EXISTS (SELECT 1 FROM login_attempt_log l WHERE l.email = v.email AND l.reason = v.reason);

-- Set realistic creation timestamps for seeded PR timelines
UPDATE purchase_request
SET created_at = request_date::timestamp + INTERVAL '10 hours 5 minutes'
WHERE request_number LIKE 'PR-2026-01%';

-- Seed one realistic OTP_PENDING payment_gateway_transaction on PO-2026-0087 (INV-DL-5531 is Auto-Matched) so Meera can test confirming Kiran's payout immediately
UPDATE purchase_order SET status = 'PAYMENT_PENDING' WHERE po_number = 'PO-2026-0087';

INSERT INTO payment_gateway_transaction (po_id, initiated_by, payment_method, amount, gateway_reference, otp_code, otp_expires_at, status)
SELECT po.po_id, init_u.user_id, 'NET_BANKING', po.grand_total, 'PG-2026-DUAL-0087', '123456', now() + INTERVAL '2 hours', 'OTP_PENDING'
FROM purchase_order po, "user" init_u
WHERE po.po_number = 'PO-2026-0087'
  AND init_u.email = 'kiran.f@company.com'
  AND NOT EXISTS (SELECT 1 FROM payment_gateway_transaction pgt WHERE pgt.gateway_reference = 'PG-2026-DUAL-0087');

