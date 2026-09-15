-- =====================================================================
-- V4__reconcile_attachment_columns.sql
-- Brings the attachment table fully in line with Attachment.java in one
-- pass, instead of discovering missing columns one restart at a time.
-- Uses IF NOT EXISTS so it's safe no matter which columns already exist.
-- =====================================================================

ALTER TABLE attachment ADD COLUMN IF NOT EXISTS reference_type VARCHAR(30);
ALTER TABLE attachment ADD COLUMN IF NOT EXISTS reference_id BIGINT;
ALTER TABLE attachment ADD COLUMN IF NOT EXISTS file_name VARCHAR(150);
ALTER TABLE attachment ADD COLUMN IF NOT EXISTS file_path VARCHAR(255);
ALTER TABLE attachment ADD COLUMN IF NOT EXISTS uploaded_by BIGINT;
ALTER TABLE attachment ADD COLUMN IF NOT EXISTS uploaded_at TIMESTAMP;

-- Backfill any existing rows so the NOT NULL constraints below don't fail
UPDATE attachment SET reference_type = 'PURCHASE_REQUISITION' WHERE reference_type IS NULL;
UPDATE attachment SET reference_id = 0 WHERE reference_id IS NULL;
UPDATE attachment SET file_path = '' WHERE file_path IS NULL;
UPDATE attachment SET uploaded_at = now() WHERE uploaded_at IS NULL;

-- Enforce the NOT NULL constraints Attachment.java requires
ALTER TABLE attachment ALTER COLUMN reference_type SET NOT NULL;
ALTER TABLE attachment ALTER COLUMN reference_id SET NOT NULL;
ALTER TABLE attachment ALTER COLUMN file_path SET NOT NULL;
ALTER TABLE attachment ALTER COLUMN uploaded_at SET NOT NULL;
ALTER TABLE attachment ALTER COLUMN uploaded_at SET DEFAULT now();

-- Add the FK to "user" if it isn't already there
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'fk_attachment_uploaded_by'
    ) THEN
ALTER TABLE attachment
    ADD CONSTRAINT fk_attachment_uploaded_by
        FOREIGN KEY (uploaded_by) REFERENCES "user"(user_id);
END IF;
END $$;