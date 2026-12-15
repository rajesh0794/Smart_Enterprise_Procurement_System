-- Upsert all demo and enterprise-role users unconditionally so every login works out of the box
INSERT INTO role (role_name, description) VALUES
    ('EMPLOYEE', 'Standard employee requester'),
    ('MANAGER', 'Department manager, approves team requests (Level 1)'),
    ('FINANCE', 'Finance controller, approves Level 2, budget & three-way match'),
    ('PROCUREMENT_HEAD', 'Head of procurement, approves Level 3 & high-value orders'),
    ('ADMIN', 'Procurement administrator'),
    ('WAREHOUSE', 'Warehouse receiver, handles incoming deliveries and GRNs'),
    ('AUDITOR', 'Read-only compliance and audit reviewer'),
    ('SUPER_ADMIN', 'Platform super administrator')
ON CONFLICT (role_name) DO NOTHING;

INSERT INTO "user" (
    organization_id,
    department_id,
    role_id,
    employee_code,
    first_name,
    last_name,
    email,
    password,
    designation,
    status,
    failed_attempts,
    locked_until
)
SELECT
    o.organization_id,
    COALESCE(d.department_id, (SELECT department_id FROM department WHERE organization_id = o.organization_id ORDER BY department_id LIMIT 1)),
    r.role_id,
    u.code,
    u.first_name,
    u.last_name,
    u.email,
    u.raw_password,
    u.designation,
    'ACTIVE',
    0,
    NULL
FROM (VALUES
    ('ENG',  'EMPLOYEE',         'EMP001',   'Rajesh',    'Kumar', 'rajesh.kumar@abctech.com', 'password123', 'Software Engineer'),
    ('IT',   'MANAGER',          'EMP002',   'Anitha',    'Reddy', 'anitha.reddy@abctech.com', 'password123', 'IT Manager'),
    ('FIN',  'FINANCE',          'EMP003',   'Rahul',     'Verma', 'rahul.verma@abctech.com',  'password123', 'Finance Executive'),
    ('PROC', 'PROCUREMENT_HEAD', 'EMP007',   'Meera',     'Iyer',  'head@abctech.com',         'password123', 'Head of Procurement'),
    ('IT',   'WAREHOUSE',        'EMP006',   'Vikram',    'Rao',   'warehouse@abctech.com',    'password123', 'Warehouse Receiver'),
    ('FIN',  'AUDITOR',          'EMP008',   'Arjun',     'Menon', 'auditor@abctech.com',      'password123', 'Compliance Auditor'),
    ('PROC', 'ADMIN',            'ADMIN001', 'Techcraft', 'Admin', 'techcraftx09@gmail.com',   'password',    'System Administrator')
) AS u(dept_code, role_name, code, first_name, last_name, email, raw_password, designation)
CROSS JOIN (SELECT organization_id FROM organization ORDER BY organization_id LIMIT 1) o
JOIN role r ON r.role_name = u.role_name
LEFT JOIN department d ON d.department_code = u.dept_code AND d.organization_id = o.organization_id
ON CONFLICT (email) DO UPDATE
SET role_id = EXCLUDED.role_id,
    department_id = COALESCE("user".department_id, EXCLUDED.department_id),
    password = EXCLUDED.password,
    status = 'ACTIVE',
    failed_attempts = 0,
    locked_until = NULL,
    updated_at = now();
