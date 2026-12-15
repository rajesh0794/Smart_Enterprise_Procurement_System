-- Add the hardware products employees can select when raising a request.
INSERT INTO category (category_name, description, status)
SELECT c.category_name, c.description, 'ACTIVE'
FROM (VALUES
    ('Keyboard', 'Computer keyboards and input devices'),
    ('Mouse', 'Computer mice and pointing devices'),
    ('Wireless', 'Wireless networking and connectivity equipment')
) AS c(category_name, description)
WHERE NOT EXISTS (
    SELECT 1 FROM category existing WHERE lower(existing.category_name) = lower(c.category_name)
);

INSERT INTO product (category_id, supplier_id, product_name, sku, brand, unit, price, description, minimum_stock, reorder_level, status, verified)
SELECT c.category_id, s.supplier_id, p.product_name, p.sku, p.brand, 'unit', p.price, p.description, 5, 2, 'ACTIVE', true
FROM (VALUES
    ('Keyboard', 'Wireless Business Keyboard', 'HW-KEYBOARD-WL', 'Logitech', 2400.00, 'Quiet wireless keyboard for office work.'),
    ('Keyboard', 'Mechanical Professional Keyboard', 'HW-KEYBOARD-MECH', 'Keychron', 6800.00, 'Durable mechanical keyboard for technical teams.'),
    ('Mouse', 'Wireless Office Mouse', 'HW-MOUSE-WL', 'Logitech', 1200.00, 'Ergonomic wireless mouse with silent clicks.'),
    ('Mouse', 'Precision Productivity Mouse', 'HW-MOUSE-PRO', 'Dell', 2400.00, 'Precision mouse for daily business productivity.'),
    ('Wireless', 'Wi-Fi 6 Business Access Point', 'HW-WIFI6-AP', 'Cisco', 18500.00, 'Managed Wi-Fi 6 access point for office networks.'),
    ('Wireless', 'USB Wireless Adapter', 'HW-USB-WIFI', 'TP-Link', 950.00, 'Compact wireless adapter for desktop connectivity.')
) AS p(category_name, product_name, sku, brand, price, description)
JOIN category c ON lower(c.category_name) = lower(p.category_name)
JOIN supplier s ON s.supplier_code = CASE
    WHEN p.brand = 'Logitech' THEN 'SUP-DELL'
    WHEN p.brand = 'Dell' THEN 'SUP-DELL'
    WHEN p.brand = 'Cisco' THEN 'SUP-DELL'
    ELSE 'SUP-DELL'
END
WHERE NOT EXISTS (SELECT 1 FROM product existing WHERE existing.sku = p.sku);