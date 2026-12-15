CREATE TABLE IF NOT EXISTS refresh_token (
    token_id BIGSERIAL PRIMARY KEY,
    token VARCHAR(255) NOT NULL UNIQUE,
    subject_email VARCHAR(150) NOT NULL,
    subject_type VARCHAR(20) NOT NULL,
    role_name VARCHAR(50) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_refresh_token_email ON refresh_token(subject_email);
