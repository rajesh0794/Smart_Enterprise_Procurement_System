-- =====================================================================
-- V6__add_budget_contract_notification.sql
-- Creates the three remaining tables missing from V1: budget,
-- contract_management, and notification — matching Budget.java,
-- ContractManagement.java, and Notification.java respectively.
-- =====================================================================

CREATE TABLE IF NOT EXISTS budget (
                                      budget_id         BIGSERIAL PRIMARY KEY,
                                      department_id     BIGINT NOT NULL REFERENCES department(department_id),
    fiscal_year       VARCHAR(9) NOT NULL,
    allocated_amount  NUMERIC(14,2) NOT NULL,
    utilized_amount   NUMERIC(14,2) NOT NULL DEFAULT 0,
    start_date        DATE,
    end_date          DATE,
    status            VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at        TIMESTAMP NOT NULL DEFAULT now(),
    updated_at        TIMESTAMP NOT NULL DEFAULT now()
    );

CREATE TABLE IF NOT EXISTS contract_management (
                                                   contract_id     BIGSERIAL PRIMARY KEY,
                                                   supplier_id     BIGINT NOT NULL REFERENCES supplier(supplier_id),
    contract_number VARCHAR(30) UNIQUE NOT NULL,
    title           VARCHAR(150),
    start_date      DATE NOT NULL,
    end_date        DATE NOT NULL,
    contract_value  NUMERIC(14,2),
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP NOT NULL DEFAULT now()
    );

CREATE TABLE IF NOT EXISTS notification (
                                            notification_id BIGSERIAL PRIMARY KEY,
                                            user_id          BIGINT NOT NULL REFERENCES "user"(user_id),
    title            VARCHAR(150) NOT NULL,
    message          VARCHAR(500),
    reference_type   VARCHAR(50),
    reference_id     BIGINT,
    is_read          BOOLEAN NOT NULL DEFAULT false,
    created_at       TIMESTAMP NOT NULL DEFAULT now()
    );

CREATE INDEX IF NOT EXISTS idx_budget_department ON budget(department_id);
CREATE INDEX IF NOT EXISTS idx_contract_supplier ON contract_management(supplier_id);
CREATE INDEX IF NOT EXISTS idx_notification_user ON notification(user_id);