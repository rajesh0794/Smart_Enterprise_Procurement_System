-- =====================================================================
-- V5__add_audit_log.sql
-- Creates the audit_log table expected by AuditLog.java, which was
-- never created in V1.
-- =====================================================================

CREATE TABLE IF NOT EXISTS audit_log (
                                         audit_id      BIGSERIAL PRIMARY KEY,
                                         table_name    VARCHAR(100) NOT NULL,
    record_id     BIGINT NOT NULL,
    action        VARCHAR(20) NOT NULL,
    performed_by  BIGINT REFERENCES "user"(user_id),
    old_value     TEXT,
    new_value     TEXT,
    performed_at  TIMESTAMP NOT NULL DEFAULT now()
    );

CREATE INDEX IF NOT EXISTS idx_audit_log_table_record ON audit_log(table_name, record_id);