INSERT INTO supplier (
    supplier_name,
    supplier_code,
    email,
    password,
    status
)
SELECT
    'Dell India Pvt Ltd',
    'SUP-DELL',
    'sales@dell.co.in',
    'supplier123',
    'ACTIVE'
WHERE NOT EXISTS (
    SELECT 1
    FROM supplier
    WHERE lower(email) = lower('sales@dell.co.in')
);

UPDATE supplier
SET password = 'supplier123',
    status = 'ACTIVE'
WHERE lower(email) = lower('sales@dell.co.in')
  AND (password IS NULL OR password = '');