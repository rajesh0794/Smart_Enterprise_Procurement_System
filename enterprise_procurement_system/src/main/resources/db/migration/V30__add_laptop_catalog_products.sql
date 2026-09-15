-- Add more products to the laptop category for purchase requests.
INSERT INTO product (category_id, supplier_id, product_name, sku, brand, unit, price, description, minimum_stock, reorder_level, status, verified)
SELECT c.category_id, s.supplier_id, p.product_name, p.sku, 'Lenovo', 'unit', p.price, p.description, 5, 2, 'ACTIVE', true
FROM (VALUES
    ('Lenovo ThinkPad E16 Gen 2', 'LEN-E16-G2', 73500.00, '16-inch business laptop with Intel Core Ultra 5 and 16GB RAM.'),
    ('Lenovo ThinkPad L14 Gen 5', 'LEN-L14-G5', 81500.00, 'Durable 14-inch business laptop with strong security features.'),
    ('Lenovo Yoga Slim 7', 'LEN-YOGA-S7', 89900.00, 'Slim performance laptop for mobile business teams.'),
    ('Lenovo V15 Gen 4', 'LEN-V15-G4', 54500.00, 'Cost-effective 15-inch laptop for everyday office work.'),
    ('Lenovo ThinkPad P16s Gen 2', 'LEN-P16S-G2', 125000.00, 'Mobile workstation laptop for engineering and analytics teams.')
) AS p(product_name, sku, price, description)
JOIN category c ON lower(c.category_name) IN ('laptop', 'laptops')
JOIN supplier s ON s.supplier_code = 'SUP-LENOVO'
WHERE NOT EXISTS (SELECT 1 FROM product existing WHERE existing.sku = p.sku);
