-- Reset seeded demo accounts so PasswordMigrationRunner hashes 'password123' cleanly under demo/dev profile
UPDATE "user"
SET password = 'password123',
    status = 'ACTIVE',
    failed_attempts = 0,
    locked_until = NULL,
    updated_at = now()
WHERE lower(email) IN (
    'anitha.reddy@abctech.com',
    'rahul.verma@abctech.com',
    'suresh.nair@abctech.com',
    'priya.sharma@abctech.com',
    'warehouse@abctech.com',
    'head@abctech.com',
    'auditor@abctech.com'
);
