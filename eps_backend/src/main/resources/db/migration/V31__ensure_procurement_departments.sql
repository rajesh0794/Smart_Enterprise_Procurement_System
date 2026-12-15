-- Ensure request forms have active departments for the default organization.
INSERT INTO department (organization_id, department_name, department_code, description, status)
SELECT o.organization_id, d.department_name, d.department_code, d.description, 'ACTIVE'
FROM organization o
CROSS JOIN (VALUES
    ('Information Technology', 'IT', 'Handles internal systems and infrastructure'),
    ('Finance', 'FIN', 'Handles payments, budgeting, and financial controls'),
    ('Procurement', 'PROC', 'Handles purchasing and supplier management'),
    ('Engineering', 'ENG', 'Builds and maintains products and technical services'),
    ('Human Resources', 'HR', 'Supports employees, hiring, and workplace operations'),
    ('Marketing', 'MKT', 'Manages brand, communications, and demand generation')
) AS d(department_name, department_code, description)
WHERE o.organization_code = 'ABC001'
  AND NOT EXISTS (
      SELECT 1
      FROM department existing
      WHERE existing.organization_id = o.organization_id
        AND lower(existing.department_code) = lower(d.department_code)
  );
