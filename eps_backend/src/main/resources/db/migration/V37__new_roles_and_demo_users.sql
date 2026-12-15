INSERT INTO role (role_name, description) VALUES
    ('MANAGER', 'Department manager, approves team requests'),
    ('FINANCE', 'Finance controller, manages budgets, three-way match, and payouts'),
    ('PROCUREMENT_HEAD', 'Head of procurement, high-value sign-off and strategy'),
    ('WAREHOUSE', 'Warehouse receiver, handles incoming deliveries and GRNs'),
    ('AUDITOR', 'Read-only compliance and audit reviewer'),
    ('SUPER_ADMIN', 'Platform super administrator')
ON CONFLICT (role_name) DO NOTHING;

UPDATE "user"
SET password = 'password123',
    status = 'ACTIVE',
    updated_at = now()
WHERE lower(email) IN (
    'anitha.reddy@abctech.com',
    'rahul.verma@abctech.com',
    'suresh.nair@abctech.com',
    'priya.sharma@abctech.com'
)
  AND (password IS NULL OR password = '' OR password = '$2a$10$placeholderhash');

INSERT INTO "user" (organization_id, department_id, role_id, employee_code, first_name, last_name, email, password, designation, status)
SELECT o.organization_id, d.department_id, r.role_id, u.code, u.first_name, u.last_name, u.email, 'password123', u.designation, 'ACTIVE'
FROM (VALUES
    ('IT',   'WAREHOUSE',        'EMP006', 'Vikram', 'Rao',   'warehouse@abctech.com', 'Warehouse Receiver'),
    ('PROC', 'PROCUREMENT_HEAD', 'EMP007', 'Meera',  'Iyer',  'head@abctech.com',      'Head of Procurement'),
    ('FIN',  'AUDITOR',          'EMP008', 'Arjun',  'Menon', 'auditor@abctech.com',   'Compliance Auditor')
) AS u(dept_code, role_name, code, first_name, last_name, email, designation)
JOIN organization o ON o.organization_code = 'ABC001'
JOIN department d ON d.department_code = u.dept_code AND d.organization_id = o.organization_id
JOIN role r ON r.role_name = u.role_name
ON CONFLICT (email) DO NOTHING;

INSERT INTO budget (department_id, fiscal_year, allocated_amount, utilized_amount)
SELECT d.department_id, '2026', 2500000.00, 620000.00
FROM department d
WHERE NOT EXISTS (
    SELECT 1 FROM budget b WHERE b.department_id = d.department_id AND b.fiscal_year = '2026'
);
