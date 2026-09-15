INSERT INTO role (role_name, description)
VALUES ('ADMIN', 'Full system access')
ON CONFLICT (role_name) DO NOTHING;

INSERT INTO "user" (
    organization_id,
    role_id,
    employee_code,
    first_name,
    last_name,
    email,
    password,
    designation,
    status
)
SELECT o.organization_id,
       r.role_id,
       'ADMIN001',
       'Techcraft',
       'Admin',
       'techcraftx09@gmail.com',
       'password',
       'System Administrator',
       'ACTIVE'
FROM organization o
JOIN role r ON r.role_name = 'ADMIN'
WHERE o.organization_code = 'ABC001'
ON CONFLICT (email) DO UPDATE
SET role_id = EXCLUDED.role_id,
    password = EXCLUDED.password,
    status = EXCLUDED.status,
    updated_at = now();