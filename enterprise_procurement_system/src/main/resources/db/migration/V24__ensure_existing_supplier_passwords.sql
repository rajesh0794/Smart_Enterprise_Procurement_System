UPDATE supplier
SET password = 'supplier123'
WHERE status = 'ACTIVE'
  AND (password IS NULL OR password = '');