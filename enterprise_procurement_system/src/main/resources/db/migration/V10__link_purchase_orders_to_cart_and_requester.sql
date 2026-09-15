ALTER TABLE purchase_order ADD COLUMN IF NOT EXISTS requested_by BIGINT REFERENCES "user"(user_id);
ALTER TABLE purchase_order ADD COLUMN IF NOT EXISTS cart_id BIGINT REFERENCES cart(cart_id);
CREATE INDEX IF NOT EXISTS idx_po_requested_by ON purchase_order(requested_by);
CREATE INDEX IF NOT EXISTS idx_po_cart ON purchase_order(cart_id);
