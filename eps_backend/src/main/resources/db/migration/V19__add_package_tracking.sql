CREATE TABLE package_tracking (
    tracking_id       BIGSERIAL PRIMARY KEY,
    po_id             BIGINT NOT NULL UNIQUE REFERENCES purchase_order(po_id) ON DELETE CASCADE,
    status            VARCHAR(30) NOT NULL DEFAULT 'CREATED',
    tracking_number   VARCHAR(100),
    carrier_name      VARCHAR(100),
    location          VARCHAR(255),
    eta               TIMESTAMP,
    actual_arrival_at TIMESTAMP,
    note              VARCHAR(500),
    updated_at        TIMESTAMP NOT NULL DEFAULT now()
);