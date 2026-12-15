-- =====================================================================
-- V2__add_approval_hierarchy.sql
-- Adds the approval_hierarchy table referenced by ApprovalHierarchy.java
-- (defines who can approve purchase requisitions at each level/department,
--  within which amount range)
-- =====================================================================

CREATE TABLE approval_hierarchy (
                                    approval_hierarchy_id BIGSERIAL PRIMARY KEY,
                                    department_id         BIGINT NOT NULL REFERENCES department(department_id),
                                    approval_level         INT NOT NULL,
                                    approver_user_id       BIGINT NOT NULL REFERENCES "user"(user_id),
                                    minimum_amount         NUMERIC(14,2),
                                    maximum_amount         NUMERIC(14,2),
                                    created_at             TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_approval_hierarchy_department ON approval_hierarchy(department_id);
CREATE INDEX idx_approval_hierarchy_approver ON approval_hierarchy(approver_user_id);