-- =====================================================================
-- V12__add_version_column_to_approval_hierarchy.sql
-- Adds the version column for optimistic locking to approval_hierarchy table
-- This column is required by the @Version annotation in ApprovalHierarchy entity
-- =====================================================================

ALTER TABLE approval_hierarchy
ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
