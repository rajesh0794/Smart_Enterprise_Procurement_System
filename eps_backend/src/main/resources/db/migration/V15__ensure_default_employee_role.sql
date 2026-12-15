INSERT INTO role (role_name, description)
VALUES ('EMPLOYEE', 'Standard employee')
ON CONFLICT (role_name) DO NOTHING;