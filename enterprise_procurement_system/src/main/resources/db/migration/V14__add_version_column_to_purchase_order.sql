-- =====================================================================
-- V14__add_version_column_to_purchase_order.sql
-- Adds the version column for optimistic locking to purchase_order table
-- This column is required by the @Version annotation in PurchaseOrder entity
-- =====================================================================

ALTER TABLE purchase_order
ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
