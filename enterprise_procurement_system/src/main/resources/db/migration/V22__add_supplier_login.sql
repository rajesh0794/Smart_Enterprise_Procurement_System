ALTER TABLE supplier ADD COLUMN IF NOT EXISTS password VARCHAR(255);

UPDATE supplier
SET password = 'supplier123'
WHERE email = 'sales@dell.co.in'
  AND (password IS NULL OR password = '');