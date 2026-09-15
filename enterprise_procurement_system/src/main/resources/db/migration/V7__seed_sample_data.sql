-- =====================================================================
-- V7__seed_sample_data.sql
-- Flyway migration: seeds all 29 tables with sample data in FK-dependency
-- order. Uses subquery lookups by natural key (email, sku, code, etc.)
-- instead of hardcoded IDs, so it's immune to sequence gaps caused by
-- prior failed/rolled-back attempts (BIGSERIAL sequences don't roll back).
-- Story: ABC Technologies procures 10 Dell laptops for the IT dept.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. organization
-- ---------------------------------------------------------------------
INSERT INTO organization (organization_name, organization_code, email, phone, city, state, country, status)
VALUES ('ABC Technologies Pvt Ltd', 'ABC001', 'contact@abctech.com', '+91-9876543210', 'Bengaluru', 'Karnataka', 'India', 'ACTIVE');

-- ---------------------------------------------------------------------
-- 2. department (manager_id set later, after users exist)
-- ---------------------------------------------------------------------
INSERT INTO department (organization_id, department_name, department_code, description, status)
SELECT o.organization_id, d.name, d.code, d.description, 'ACTIVE'
FROM organization o
         CROSS JOIN (VALUES
                         ('Information Technology', 'IT', 'Handles internal systems and infrastructure'),
                         ('Finance', 'FIN', 'Handles payments and budgeting'),
                         ('Procurement', 'PROC', 'Handles purchasing and supplier management')
) AS d(name, code, description)
WHERE o.organization_code = 'ABC001';

-- ---------------------------------------------------------------------
-- 3. role
-- ---------------------------------------------------------------------
INSERT INTO role (role_name, description) VALUES
                                              ('EMPLOYEE', 'Standard employee'),
                                              ('MANAGER', 'Department manager, can approve requests'),
                                              ('FINANCE', 'Finance team, handles payments'),
                                              ('PROCUREMENT_OFFICER', 'Creates and manages purchase orders'),
                                              ('ADMIN', 'Full system access');

-- ---------------------------------------------------------------------
-- 4. permission
-- ---------------------------------------------------------------------
INSERT INTO permission (permission_name, module, description) VALUES
                                                                  ('CREATE_REQUEST', 'PROCUREMENT', 'Create a purchase request'),
                                                                  ('APPROVE_REQUEST', 'PROCUREMENT', 'Approve a purchase request'),
                                                                  ('CREATE_PO', 'PROCUREMENT', 'Create a purchase order'),
                                                                  ('MAKE_PAYMENT', 'FINANCE', 'Process supplier payments'),
                                                                  ('MANAGE_USERS', 'ADMIN', 'Create and manage user accounts');

-- ---------------------------------------------------------------------
-- role_permission (join table) - looked up by role_name / permission_name
-- ---------------------------------------------------------------------
INSERT INTO role_permission (role_id, permission_id)
SELECT r.role_id, p.permission_id
FROM (VALUES
          ('EMPLOYEE', 'CREATE_REQUEST'),
          ('MANAGER', 'CREATE_REQUEST'),
          ('MANAGER', 'APPROVE_REQUEST'),
          ('FINANCE', 'MAKE_PAYMENT'),
          ('PROCUREMENT_OFFICER', 'CREATE_PO'),
          ('ADMIN', 'CREATE_REQUEST'),
          ('ADMIN', 'APPROVE_REQUEST'),
          ('ADMIN', 'CREATE_PO'),
          ('ADMIN', 'MAKE_PAYMENT'),
          ('ADMIN', 'MANAGE_USERS')
     ) AS rp(role_name, permission_name)
         JOIN role r ON r.role_name = rp.role_name
         JOIN permission p ON p.permission_name = rp.permission_name;

-- ---------------------------------------------------------------------
-- 5. "user" - looked up by organization_code / department_code / role_name
-- ---------------------------------------------------------------------
INSERT INTO "user" (organization_id, department_id, role_id, employee_code, first_name, last_name, email, phone, password, designation, status)
SELECT o.organization_id, d.department_id, r.role_id,
       u.employee_code, u.first_name, u.last_name, u.email, u.phone, u.password, u.designation, 'ACTIVE'
FROM (VALUES
          ('IT',   'EMPLOYEE',             'EMP001', 'Rajesh', 'Kumar',  'rajesh.kumar@abctech.com',  '+91-9000000001', '$2a$10$placeholderhash', 'Software Engineer'),
          ('IT',   'MANAGER',              'EMP002', 'Anitha', 'Reddy',  'anitha.reddy@abctech.com',  '+91-9000000002', '$2a$10$placeholderhash', 'IT Manager'),
          ('FIN',  'FINANCE',              'EMP003', 'Rahul',  'Verma',  'rahul.verma@abctech.com',   '+91-9000000003', '$2a$10$placeholderhash', 'Finance Executive'),
          ('PROC', 'PROCUREMENT_OFFICER',  'EMP004', 'Suresh', 'Nair',   'suresh.nair@abctech.com',   '+91-9000000004', '$2a$10$placeholderhash', 'Procurement Officer'),
          ('PROC', 'ADMIN',                'EMP005', 'Priya',  'Sharma', 'priya.sharma@abctech.com',  '+91-9000000005', '$2a$10$placeholderhash', 'System Administrator')
     ) AS u(dept_code, role_name, employee_code, first_name, last_name, email, phone, password, designation)
         JOIN organization o ON o.organization_code = 'ABC001'
         JOIN department d ON d.department_code = u.dept_code AND d.organization_id = o.organization_id
         JOIN role r ON r.role_name = u.role_name;

-- Backfill department managers, looked up by email
UPDATE department SET manager_id = (SELECT user_id FROM "user" WHERE email = 'anitha.reddy@abctech.com')
WHERE department_code = 'IT';
UPDATE department SET manager_id = (SELECT user_id FROM "user" WHERE email = 'rahul.verma@abctech.com')
WHERE department_code = 'FIN';
UPDATE department SET manager_id = (SELECT user_id FROM "user" WHERE email = 'suresh.nair@abctech.com')
WHERE department_code = 'PROC';

-- ---------------------------------------------------------------------
-- 6. category
-- ---------------------------------------------------------------------
INSERT INTO category (category_name, description, status) VALUES
                                                              ('Laptop', 'Portable computers', 'ACTIVE'),
                                                              ('Printer', 'Printing equipment', 'ACTIVE'),
                                                              ('Furniture', 'Office furniture', 'ACTIVE');

-- ---------------------------------------------------------------------
-- 7. product - looked up by category_name
-- ---------------------------------------------------------------------
INSERT INTO product (category_id, product_name, sku, brand, unit, price, minimum_stock, reorder_level, status)
SELECT c.category_id, p.product_name, p.sku, p.brand, p.unit, p.price, p.minimum_stock, p.reorder_level, 'ACTIVE'
FROM (VALUES
          ('Laptop',    'Dell Latitude 5440',      'DELL-LAT-5440', 'Dell',      'unit', 850.00, 5, 5),
          ('Printer',   'HP LaserJet Pro',         'HP-LJ-PRO',     'HP',        'unit', 220.00, 2, 2),
          ('Furniture', 'Ergonomic Office Chair',  'FURN-CHAIR-01', 'Steelcase', 'unit', 310.00, 3, 3)
     ) AS p(category_name, product_name, sku, brand, unit, price, minimum_stock, reorder_level)
         JOIN category c ON c.category_name = p.category_name;

-- ---------------------------------------------------------------------
-- 8. product_image - looked up by sku
-- ---------------------------------------------------------------------
INSERT INTO product_image (product_id, image_url, is_primary)
SELECT pr.product_id, i.image_url, true
FROM (VALUES
          ('DELL-LAT-5440', 'https://cdn.abctech.com/products/dell-latitude-5440.jpg'),
          ('HP-LJ-PRO',      'https://cdn.abctech.com/products/hp-laserjet-pro.jpg'),
          ('FURN-CHAIR-01',  'https://cdn.abctech.com/products/ergonomic-chair.jpg')
     ) AS i(sku, image_url)
         JOIN product pr ON pr.sku = i.sku;

-- ---------------------------------------------------------------------
-- 9. warehouse - looked up by manager email
-- ---------------------------------------------------------------------
INSERT INTO warehouse (warehouse_name, warehouse_code, location, manager_id, phone, status)
SELECT 'Main Warehouse', 'WH-MAIN', 'Bengaluru, Karnataka', u.user_id, '+91-9000000004', 'ACTIVE'
FROM "user" u WHERE u.email = 'suresh.nair@abctech.com';

-- ---------------------------------------------------------------------
-- 10. inventory - looked up by warehouse_code / sku
-- ---------------------------------------------------------------------
INSERT INTO inventory (warehouse_id, product_id, available_quantity, reserved_quantity, damaged_quantity, reorder_level, last_stock_update)
SELECT w.warehouse_id, pr.product_id, inv.qty, 0, 0, inv.reorder, now()
FROM (VALUES
          ('DELL-LAT-5440', 5, 5),
          ('HP-LJ-PRO', 8, 2),
          ('FURN-CHAIR-01', 12, 3)
     ) AS inv(sku, qty, reorder)
         JOIN product pr ON pr.sku = inv.sku
         CROSS JOIN warehouse w
WHERE w.warehouse_code = 'WH-MAIN';

-- ---------------------------------------------------------------------
-- 11. supplier
-- ---------------------------------------------------------------------
INSERT INTO supplier (supplier_name, supplier_code, email, phone, gst_number, address, city, state, country, rating, status) VALUES
    ('Dell India Pvt Ltd', 'SUP-DELL', 'sales@dell.co.in', '+91-8000000001', '29AACCD1234F1Z5', 'Electronic City', 'Bengaluru', 'Karnataka', 'India', 4.7, 'ACTIVE');

-- ---------------------------------------------------------------------
-- 12. supplier_contact - looked up by supplier_code
-- ---------------------------------------------------------------------
INSERT INTO supplier_contact (supplier_id, contact_name, designation, email, phone, mobile, is_primary)
SELECT s.supplier_id, 'Ramesh Kumar', 'Account Manager', 'ramesh.kumar@dell.co.in', '+91-8000000002', '+91-9800000001', true
FROM supplier s WHERE s.supplier_code = 'SUP-DELL';

-- ---------------------------------------------------------------------
-- 13. purchase_request - looked up by email / department_code
-- ---------------------------------------------------------------------
INSERT INTO purchase_request (request_number, requested_by, department_id, request_date, required_date, priority, status, remarks)
SELECT 'PR-2026-0001', u.user_id, d.department_id, CURRENT_DATE, CURRENT_DATE + INTERVAL '14 days', 'HIGH', 'APPROVED',
    'Need laptops for new employees joining next month'
FROM "user" u
    JOIN department d ON d.department_code = 'IT' AND d.organization_id = u.organization_id
WHERE u.email = 'rajesh.kumar@abctech.com';

-- ---------------------------------------------------------------------
-- 14. purchase_request_item - looked up by request_number / sku
-- ---------------------------------------------------------------------
INSERT INTO purchase_request_item (request_id, product_id, quantity, estimated_price, remarks)
SELECT pr.request_id, p.product_id, 10, 850.00, 'Standard configuration, 16GB RAM'
FROM purchase_request pr, product p
WHERE pr.request_number = 'PR-2026-0001' AND p.sku = 'DELL-LAT-5440';

-- ---------------------------------------------------------------------
-- 15. approval_hierarchy - looked up by department_code / email
-- ---------------------------------------------------------------------
INSERT INTO approval_hierarchy (department_id, approval_level, approver_user_id, minimum_amount, maximum_amount)
SELECT d.department_id, ah.level, u.user_id, ah.min_amt, ah.max_amt
FROM (VALUES
          (1, 'anitha.reddy@abctech.com', 0.00, 5000.00),
          (2, 'priya.sharma@abctech.com', 5000.01, 50000.00)
     ) AS ah(level, email, min_amt, max_amt)
         JOIN "user" u ON u.email = ah.email
         JOIN department d ON d.department_code = 'IT';

-- ---------------------------------------------------------------------
-- 16. approval_history - looked up by request_number / email
-- ---------------------------------------------------------------------
INSERT INTO approval_history (request_id, approved_by, approval_level, status, comments, approved_at)
SELECT pr.request_id, u.user_id, 1, 'APPROVED', 'Approved, within department budget', now()
FROM purchase_request pr, "user" u
WHERE pr.request_number = 'PR-2026-0001' AND u.email = 'anitha.reddy@abctech.com';

-- ---------------------------------------------------------------------
-- 17. purchase_order - looked up by supplier_code / request_number
-- ---------------------------------------------------------------------
INSERT INTO purchase_order (po_number, supplier_id, request_id, order_date, expected_delivery_date, total_amount, tax_amount, discount, grand_total, status)
SELECT 'PO-1001', s.supplier_id, pr.request_id, CURRENT_DATE, CURRENT_DATE + INTERVAL '10 days', 8500.00, 1530.00, 0.00, 10030.00, 'CREATED'
FROM supplier s, purchase_request pr
WHERE s.supplier_code = 'SUP-DELL' AND pr.request_number = 'PR-2026-0001';

-- ---------------------------------------------------------------------
-- 18. purchase_order_item - looked up by po_number / sku
-- ---------------------------------------------------------------------
INSERT INTO purchase_order_item (po_id, product_id, quantity, unit_price, tax, discount, subtotal)
SELECT po.po_id, p.product_id, 10, 850.00, 1530.00, 0.00, 10030.00
FROM purchase_order po, product p
WHERE po.po_number = 'PO-1001' AND p.sku = 'DELL-LAT-5440';

-- ---------------------------------------------------------------------
-- 19. goods_receipt - looked up by po_number / email
-- ---------------------------------------------------------------------
INSERT INTO goods_receipt (grn_number, po_id, received_by, received_date, remarks, status)
SELECT 'GRN-001', po.po_id, u.user_id, CURRENT_DATE, 'All units received in good condition', 'RECEIVED'
FROM purchase_order po, "user" u
WHERE po.po_number = 'PO-1001' AND u.email = 'suresh.nair@abctech.com';

-- ---------------------------------------------------------------------
-- 20. goods_receipt_item - looked up by grn_number / sku
-- ---------------------------------------------------------------------
INSERT INTO goods_receipt_item (grn_id, product_id, ordered_quantity, received_quantity, accepted_quantity, rejected_quantity)
SELECT gr.grn_id, p.product_id, 10, 10, 10, 0
FROM goods_receipt gr, product p
WHERE gr.grn_number = 'GRN-001' AND p.sku = 'DELL-LAT-5440';

-- Reflect the receipt in inventory (available stock goes from 5 -> 15)
UPDATE inventory SET available_quantity = available_quantity + 10, last_stock_update = now()
WHERE warehouse_id = (SELECT warehouse_id FROM warehouse WHERE warehouse_code = 'WH-MAIN')
  AND product_id = (SELECT product_id FROM product WHERE sku = 'DELL-LAT-5440');

-- ---------------------------------------------------------------------
-- 21. invoice - looked up by supplier_code / po_number
-- ---------------------------------------------------------------------
INSERT INTO invoice (supplier_id, po_id, invoice_number, invoice_date, subtotal, tax, discount, total_amount, status)
SELECT s.supplier_id, po.po_id, 'INV-1001', CURRENT_DATE, 8500.00, 1530.00, 0.00, 10030.00, 'PENDING'
FROM supplier s, purchase_order po
WHERE s.supplier_code = 'SUP-DELL' AND po.po_number = 'PO-1001';

-- ---------------------------------------------------------------------
-- 22. invoice_item - looked up by invoice_number / sku
-- ---------------------------------------------------------------------
INSERT INTO invoice_item (invoice_id, product_id, quantity, price, tax, subtotal)
SELECT inv.invoice_id, p.product_id, 10, 850.00, 1530.00, 10030.00
FROM invoice inv, product p
WHERE inv.invoice_number = 'INV-1001' AND p.sku = 'DELL-LAT-5440';

-- ---------------------------------------------------------------------
-- 23. payment - looked up by invoice_number
-- ---------------------------------------------------------------------
INSERT INTO payment (invoice_id, payment_reference, payment_method, payment_date, amount, payment_status, remarks)
SELECT inv.invoice_id, 'TXN-98765', 'BANK_TRANSFER', CURRENT_DATE, 10030.00, 'PAID', 'Paid in full via NEFT'
FROM invoice inv WHERE inv.invoice_number = 'INV-1001';

-- Mark the invoice as paid now that payment is recorded
UPDATE invoice SET status = 'PAID' WHERE invoice_number = 'INV-1001';

-- ---------------------------------------------------------------------
-- 24. stock_movement - looked up by warehouse_code / sku / email
-- ---------------------------------------------------------------------
INSERT INTO stock_movement (warehouse_id, product_id, movement_type, quantity, reference_type, reference_id, performed_by, movement_date)
SELECT w.warehouse_id, p.product_id, 'IN', 10, 'GOODS_RECEIPT',
       (SELECT grn_id FROM goods_receipt WHERE grn_number = 'GRN-001'),
       u.user_id, now()
FROM warehouse w, product p, "user" u
WHERE w.warehouse_code = 'WH-MAIN' AND p.sku = 'DELL-LAT-5440' AND u.email = 'suresh.nair@abctech.com';

-- ---------------------------------------------------------------------
-- 25. budget - looked up by department_code
-- ---------------------------------------------------------------------
INSERT INTO budget (department_id, fiscal_year, allocated_amount, utilized_amount, start_date, end_date, status)
SELECT d.department_id, 'FY2026-27', 100000.00, 10030.00, '2026-04-01', '2027-03-31', 'ACTIVE'
FROM department d WHERE d.department_code = 'IT';

-- ---------------------------------------------------------------------
-- 26. contract_management - looked up by supplier_code
-- ---------------------------------------------------------------------
INSERT INTO contract_management (supplier_id, contract_number, title, start_date, end_date, contract_value, status)
SELECT s.supplier_id, 'CNT-2026-001', 'Annual Laptop Supply Agreement', '2026-01-01', '2026-12-31', 200000.00, 'ACTIVE'
FROM supplier s WHERE s.supplier_code = 'SUP-DELL';

-- ---------------------------------------------------------------------
-- 27. attachment - looked up by po_number / invoice_number / email
--     (module_name is a leftover NOT NULL column from the original V1
--      schema, kept alongside the newer reference_type/file_path columns
--      added in V4 - both are populated here for compatibility)
-- ---------------------------------------------------------------------
INSERT INTO attachment (module_name, reference_type, reference_id, file_name, file_url, file_path, uploaded_by, uploaded_at)
SELECT 'PURCHASE_ORDER', 'PURCHASE_ORDER', po.po_id, 'purchase_order_PO-1001.pdf', '/files/po/PO-1001.pdf', '/files/po/PO-1001.pdf', u.user_id, now()
FROM purchase_order po, "user" u
WHERE po.po_number = 'PO-1001' AND u.email = 'suresh.nair@abctech.com';

INSERT INTO attachment (module_name, reference_type, reference_id, file_name, file_url, file_path, uploaded_by, uploaded_at)
SELECT 'INVOICE', 'INVOICE', inv.invoice_id, 'invoice_INV-1001.pdf', '/files/invoice/INV-1001.pdf', '/files/invoice/INV-1001.pdf', u.user_id, now()
FROM invoice inv, "user" u
WHERE inv.invoice_number = 'INV-1001' AND u.email = 'rahul.verma@abctech.com';

-- ---------------------------------------------------------------------
-- 28. audit_log - looked up by request_number / invoice_number / email
-- ---------------------------------------------------------------------
INSERT INTO audit_log (table_name, record_id, action, performed_by, old_value, new_value, performed_at)
SELECT 'purchase_request', pr.request_id, 'APPROVE', u.user_id, '{"status":"PENDING_APPROVAL"}', '{"status":"APPROVED"}', now()
FROM purchase_request pr, "user" u
WHERE pr.request_number = 'PR-2026-0001' AND u.email = 'anitha.reddy@abctech.com';

INSERT INTO audit_log (table_name, record_id, action, performed_by, old_value, new_value, performed_at)
SELECT 'invoice', inv.invoice_id, 'UPDATE', u.user_id, '{"status":"PENDING"}', '{"status":"PAID"}', now()
FROM invoice inv, "user" u
WHERE inv.invoice_number = 'INV-1001' AND u.email = 'rahul.verma@abctech.com';

-- ---------------------------------------------------------------------
-- 29. notification - looked up by email / request_number / po_number
-- ---------------------------------------------------------------------
INSERT INTO notification (user_id, title, message, reference_type, reference_id, is_read)
SELECT u.user_id, 'Purchase request approved', 'Your request PR-2026-0001 was approved by Anitha Reddy.',
       'PURCHASE_REQUEST', pr.request_id, false
FROM "user" u, purchase_request pr
WHERE u.email = 'rajesh.kumar@abctech.com' AND pr.request_number = 'PR-2026-0001';

INSERT INTO notification (user_id, title, message, reference_type, reference_id, is_read)
SELECT u.user_id, 'New purchase order created', 'PO-1001 has been created for Dell India Pvt Ltd.',
       'PURCHASE_ORDER', po.po_id, false
FROM "user" u, purchase_order po
WHERE u.email = 'suresh.nair@abctech.com' AND po.po_number = 'PO-1001';

-- =====================================================================
-- Done. All 29 tables now have at least one row, telling one coherent
-- story: ABC Technologies requested, approved, ordered, received,
-- invoiced, and paid for 10 Dell laptops. No hardcoded IDs anywhere,
-- so this is safe even after prior failed/retried migration attempts.
-- =====================================================================