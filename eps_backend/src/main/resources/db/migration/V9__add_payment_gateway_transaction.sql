CREATE TABLE payment_gateway_transaction (
    gateway_transaction_id BIGSERIAL PRIMARY KEY,
    po_id BIGINT NOT NULL REFERENCES purchase_order(po_id),
    contract_id BIGINT NOT NULL REFERENCES contract_management(contract_id),
    initiated_by BIGINT NOT NULL REFERENCES "user"(user_id),
    payment_method VARCHAR(30) NOT NULL,
    amount NUMERIC(14,2) NOT NULL,
    gateway_reference VARCHAR(50) NOT NULL UNIQUE,
    otp_code VARCHAR(6) NOT NULL,
    otp_expires_at TIMESTAMP NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'OTP_PENDING',
    failure_reason VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    confirmed_at TIMESTAMP
);

CREATE INDEX idx_payment_gateway_transaction_po ON payment_gateway_transaction(po_id);
CREATE INDEX idx_payment_gateway_transaction_status ON payment_gateway_transaction(status);
