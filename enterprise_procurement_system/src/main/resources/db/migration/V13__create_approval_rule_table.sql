-- =====================================================================
-- V13__create_approval_rule_table.sql
-- Creates the approval_rule table for ApprovalRule entity
-- =====================================================================

CREATE TABLE approval_rule (
    approval_rule_id BIGSERIAL PRIMARY KEY,
    rule_name VARCHAR(100) NOT NULL,
    rule_type VARCHAR(50),
    department_id BIGINT REFERENCES department(department_id),
    minimum_amount NUMERIC(14,2),
    maximum_amount NUMERIC(14,2),
    required_approval_level INT NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    updated_at TIMESTAMP
);

CREATE INDEX idx_approval_rule_department ON approval_rule(department_id);
CREATE INDEX idx_approval_rule_status ON approval_rule(status);
