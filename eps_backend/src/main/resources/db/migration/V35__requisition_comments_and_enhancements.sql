ALTER TABLE purchase_request
    ADD COLUMN IF NOT EXISTS urgency VARCHAR(20) DEFAULT 'NORMAL',
    ADD COLUMN IF NOT EXISTS justification VARCHAR(1000),
    ADD COLUMN IF NOT EXISTS is_draft BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS requisition_comment (
    comment_id BIGSERIAL PRIMARY KEY,
    request_id BIGINT NOT NULL REFERENCES purchase_request(request_id) ON DELETE CASCADE,
    author_id BIGINT,
    author_name VARCHAR(150) NOT NULL,
    author_role VARCHAR(50),
    body VARCHAR(1000) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_req_comment_request_id ON requisition_comment(request_id);
