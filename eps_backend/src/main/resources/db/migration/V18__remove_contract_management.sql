ALTER TABLE payment_gateway_transaction
    DROP COLUMN IF EXISTS contract_id;

DROP TABLE IF EXISTS contract_management;