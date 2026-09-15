-- =====================================================================
-- V3__add_file_path_to_attachment.sql
-- Adds the file_path column expected by Attachment.java, which was
-- missing from the attachment table created in V1.
-- =====================================================================

ALTER TABLE attachment ADD COLUMN file_path VARCHAR(255) NOT NULL DEFAULT '';
ALTER TABLE attachment ALTER COLUMN file_path DROP DEFAULT;