-- All laptop products are supplied by one Lenovo supplier.
INSERT INTO supplier (supplier_name, supplier_code, email, password, phone, country, status)
SELECT 'Lenovo India Pvt Ltd', 'SUP-LENOVO', 'sales@lenovo.eps', 'supplier123', '+91-8000000020', 'India', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM supplier WHERE supplier_code = 'SUP-LENOVO');

INSERT INTO product (category_id, supplier_id, product_name, sku, brand, unit, price, description, minimum_stock, reorder_level, status, verified)
SELECT c.category_id, s.supplier_id, p.product_name, p.sku, 'Lenovo', 'unit', p.price, p.description, 5, 2, 'ACTIVE', true
FROM (VALUES
    ('Lenovo ThinkPad E14 Gen 5', 'LEN-E14-G5', 68500.00, '14-inch business laptop with Intel Core i5 and 16GB RAM.'),
    ('Lenovo ThinkPad T14 Gen 4', 'LEN-T14-G4', 94500.00, '14-inch professional laptop with business-grade security.'),
    ('Lenovo ThinkPad X1 Carbon Gen 11', 'LEN-X1C-G11', 138000.00, 'Premium lightweight 14-inch business laptop.'),
    ('Lenovo IdeaPad Slim 5', 'LEN-IDEAPAD-S5', 62500.00, 'Slim 15-inch laptop for everyday office productivity.'),
    ('Lenovo ThinkBook 14 Gen 6', 'LEN-TBOOK14-G6', 75500.00, 'Modern 14-inch laptop for growing business teams.')
) AS p(product_name, sku, price, description)
JOIN category c ON lower(c.category_name) = 'laptop'
JOIN supplier s ON s.supplier_code = 'SUP-LENOVO'
WHERE NOT EXISTS (SELECT 1 FROM product existing WHERE existing.sku = p.sku);

UPDATE product AS laptop
SET supplier_id = supplier.supplier_id
FROM supplier, category
WHERE supplier.supplier_code = 'SUP-LENOVO'
  AND category.category_id = laptop.category_id
  AND lower(category.category_name) = 'laptop';