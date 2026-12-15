UPDATE "user"
SET password = 'password123',
    status = 'ACTIVE',
    updated_at = now()
WHERE lower(email) = lower('rajesh.kumar@abctech.com')
  AND (password IS NULL OR password = '' OR password = '$2a$10$placeholderhash');

UPDATE supplier
SET password = 'supplier123',
    status = 'ACTIVE'
WHERE lower(email) IN (
    'sales@dell.co.in',
    'sales@microsoft.eps',
    'sales@adobe.eps',
    'sales@atlassian.eps',
    'sales@zoho.eps',
    'sales@slack.eps'
)
  AND (password IS NULL OR password = '');
