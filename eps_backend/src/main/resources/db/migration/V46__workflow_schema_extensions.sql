-- =====================================================================
-- V46__workflow_schema_extensions.sql
-- Adds schema extensions for all 8 enterprise role workflows, dual-control
-- payouts, configurable approval thresholds, login attempt audit,
-- SoD violation tracking, manager delegation, and S3/outbox observability.
-- =====================================================================

-- 1. Ensure all 8 enterprise roles exist
INSERT INTO role (role_name, description) VALUES
    ('EMPLOYEE', 'Standard employee requester'),
    ('MANAGER', 'Department manager, Level 1 approval'),
    ('FINANCE', 'Finance controller, Level 2 budget reservation, 3-way match, and dual-control payout'),
    ('PROCUREMENT_HEAD', 'Head of procurement, Level 3 executive approval and PO conversion'),
    ('WAREHOUSE', 'Warehouse receiver, confirms GRNs and tracks inventory'),
    ('AUDITOR', 'Read-only compliance auditor'),
    ('ADMIN', 'System administrator (user, security, master data, health)'),
    ('SUPER_ADMIN', 'Platform super administrator')
ON CONFLICT (role_name) DO NOTHING;

-- 2. User security & hierarchy fields
ALTER TABLE "user"
    ADD COLUMN IF NOT EXISTS manager_id BIGINT REFERENCES "user"(user_id),
    ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS unlock_reason VARCHAR(500),
    ADD COLUMN IF NOT EXISTS unlocked_by BIGINT,
    ADD COLUMN IF NOT EXISTS unlocked_at TIMESTAMP;

-- 3. Department cost center & budget quarter
ALTER TABLE department
    ADD COLUMN IF NOT EXISTS cost_center VARCHAR(50);

ALTER TABLE budget
    ADD COLUMN IF NOT EXISTS quarter VARCHAR(10) DEFAULT 'Q3';

-- 4. Cost centers master table
CREATE TABLE IF NOT EXISTS cost_center (
    cost_center_id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    department_id BIGINT REFERENCES department(department_id),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

-- 5. Purchase requisition enhancements (cost center, GST/total, quotations, changes requested)
ALTER TABLE purchase_request
    ADD COLUMN IF NOT EXISTS cost_center VARCHAR(50),
    ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(14,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS total_amount NUMERIC(14,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS quotation_file_key VARCHAR(255),
    ADD COLUMN IF NOT EXISTS quotation_file_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS second_quotation_key VARCHAR(255),
    ADD COLUMN IF NOT EXISTS second_quotation_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS changes_requested_note VARCHAR(1000);

-- 6. Purchase order enhancements (payment terms, supplier acceptance/proposed date)
ALTER TABLE purchase_order
    ADD COLUMN IF NOT EXISTS payment_terms VARCHAR(50) DEFAULT 'Net 30',
    ADD COLUMN IF NOT EXISTS supplier_response_status VARCHAR(30) DEFAULT 'PENDING',
    ADD COLUMN IF NOT EXISTS proposed_delivery_date DATE,
    ADD COLUMN IF NOT EXISTS supplier_response_note VARCHAR(500);

-- 7. Goods receipt enhancements (quantities, damage, photo proof)
ALTER TABLE goods_receipt
    ADD COLUMN IF NOT EXISTS ordered_quantity INT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS received_quantity INT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS damaged_quantity INT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS photo_key VARCHAR(255);

-- 8. Invoice enhancements (PDF S3 key, override/dispute audit, qty matching)
ALTER TABLE invoice
    ADD COLUMN IF NOT EXISTS pdf_file_key VARCHAR(255),
    ADD COLUMN IF NOT EXISTS pdf_file_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS override_reason VARCHAR(500),
    ADD COLUMN IF NOT EXISTS overridden_by BIGINT,
    ADD COLUMN IF NOT EXISTS overridden_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS dispute_reason VARCHAR(500),
    ADD COLUMN IF NOT EXISTS qty_ordered INT,
    ADD COLUMN IF NOT EXISTS qty_received INT,
    ADD COLUMN IF NOT EXISTS qty_invoiced INT;

-- 9. Dual-control payment tracking (two distinct Finance users)
ALTER TABLE payment_gateway_transaction
    ADD COLUMN IF NOT EXISTS confirmed_by BIGINT REFERENCES "user"(user_id);

ALTER TABLE payment
    ADD COLUMN IF NOT EXISTS initiated_by BIGINT REFERENCES "user"(user_id),
    ADD COLUMN IF NOT EXISTS confirmed_by BIGINT REFERENCES "user"(user_id);

-- 10. Supplier compliance & scorecard fields
ALTER TABLE supplier
    ADD COLUMN IF NOT EXISTS blacklisted BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS blacklist_reason VARCHAR(500),
    ADD COLUMN IF NOT EXISTS on_time_delivery_pct NUMERIC(5,2) DEFAULT 96.00,
    ADD COLUMN IF NOT EXISTS rejection_rate_pct NUMERIC(5,2) DEFAULT 2.00;

-- 11. Approval rules enhancements
ALTER TABLE approval_rule
    ADD COLUMN IF NOT EXISTS requires_second_quotation BOOLEAN NOT NULL DEFAULT FALSE;

-- 12. Vendor comparison quotes
CREATE TABLE IF NOT EXISTS vendor_quote (
    quote_id BIGSERIAL PRIMARY KEY,
    product_id BIGINT NOT NULL REFERENCES product(product_id) ON DELETE CASCADE,
    supplier_id BIGINT NOT NULL REFERENCES supplier(supplier_id) ON DELETE CASCADE,
    unit_price NUMERIC(14,2) NOT NULL,
    lead_time_days INT NOT NULL DEFAULT 5,
    notes VARCHAR(255),
    is_preferred BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

-- 13. System configuration (thresholds, tolerance, SLA, lockout policy)
CREATE TABLE IF NOT EXISTS system_config (
    config_key VARCHAR(80) PRIMARY KEY,
    config_value VARCHAR(255) NOT NULL,
    description VARCHAR(500),
    updated_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT now()
);

-- 14. Login attempt log (Admin security & Auditor failed-login spikes)
CREATE TABLE IF NOT EXISTS login_attempt_log (
    attempt_id BIGSERIAL PRIMARY KEY,
    email VARCHAR(150) NOT NULL,
    user_id BIGINT,
    ip_address VARCHAR(64),
    success BOOLEAN NOT NULL,
    reason VARCHAR(255),
    attempted_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_login_attempt_email ON login_attempt_log(email, attempted_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_attempt_ip ON login_attempt_log(ip_address, attempted_at DESC);

-- 15. Separation of Duties (SoD) violation audit table
CREATE TABLE IF NOT EXISTS sod_violation_log (
    violation_id BIGSERIAL PRIMARY KEY,
    user_id BIGINT,
    user_email VARCHAR(150),
    user_role VARCHAR(40),
    action_type VARCHAR(60),
    target_type VARCHAR(60),
    target_id VARCHAR(64),
    reason VARCHAR(500),
    attempted_at TIMESTAMP NOT NULL DEFAULT now()
);

-- 16. Manager out-of-office delegation persistence
CREATE TABLE IF NOT EXISTS manager_delegation (
    delegation_id BIGSERIAL PRIMARY KEY,
    manager_id BIGINT NOT NULL REFERENCES "user"(user_id),
    delegate_id BIGINT NOT NULL REFERENCES "user"(user_id),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

-- 17. Storage / S3 upload error tracking for Admin System Health
CREATE TABLE IF NOT EXISTS storage_error_log (
    error_id BIGSERIAL PRIMARY KEY,
    operation VARCHAR(40),
    object_key VARCHAR(255),
    error_message VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

-- 18. Ensure attachment legacy columns are nullable so JPA AttachmentRepository saves cleanly
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'attachment' AND column_name = 'module_name') THEN
        ALTER TABLE attachment ALTER COLUMN module_name DROP NOT NULL;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'attachment' AND column_name = 'file_url') THEN
        ALTER TABLE attachment ALTER COLUMN file_url DROP NOT NULL;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'attachment' AND column_name = 'uploaded_by') THEN
        ALTER TABLE attachment ALTER COLUMN uploaded_by DROP NOT NULL;
    END IF;
END $$;
