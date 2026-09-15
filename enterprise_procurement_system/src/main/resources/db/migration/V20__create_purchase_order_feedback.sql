CREATE TABLE purchase_order_feedback (
    feedback_id       BIGSERIAL PRIMARY KEY,
    po_id             BIGINT NOT NULL REFERENCES purchase_order(po_id) ON DELETE CASCADE,
    reviewer_user_id  BIGINT NOT NULL REFERENCES "user"(user_id) ON DELETE CASCADE,
    rating            INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review            VARCHAR(2000),
    created_at        TIMESTAMP NOT NULL DEFAULT now(),
    CONSTRAINT uk_purchase_order_feedback_reviewer UNIQUE (po_id, reviewer_user_id)
);
