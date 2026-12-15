-- Bring every active catalog category to at least five products.
-- Existing SKUs are protected so this migration is safe to rerun in development.
INSERT INTO product (category_id, supplier_id, product_name, sku, brand, unit, price, description, minimum_stock, reorder_level, status, verified)
SELECT c.category_id, s.supplier_id, p.product_name, p.sku, p.brand, p.unit, p.price, p.description, 5, 2, 'ACTIVE', true
FROM (VALUES
    ('Keyboard', 'Compact Wireless Keyboard', 'HW-KEYBOARD-COMPACT', 'Logitech', 'unit', 1800.00, 'Compact wireless keyboard for shared workstations.'),
    ('Keyboard', 'USB Business Keyboard', 'HW-KEYBOARD-USB', 'Dell', 'unit', 1300.00, 'Reliable USB keyboard for office teams.'),
    ('Keyboard', 'Ergonomic Split Keyboard', 'HW-KEYBOARD-ERGO', 'Microsoft', 'unit', 4500.00, 'Ergonomic split keyboard for long working sessions.'),
    ('Mouse', 'Bluetooth Travel Mouse', 'HW-MOUSE-BT', 'Logitech', 'unit', 1600.00, 'Portable Bluetooth mouse for hybrid employees.'),
    ('Mouse', 'Ergonomic Vertical Mouse', 'HW-MOUSE-VERTICAL', 'Microsoft', 'unit', 3200.00, 'Vertical ergonomic mouse for comfortable daily use.'),
    ('Mouse', 'USB Optical Mouse', 'HW-MOUSE-USB', 'Dell', 'unit', 850.00, 'Plug-and-play optical mouse for office desktops.'),
    ('Wireless', 'Wireless Presentation Remote', 'HW-WIRELESS-REMOTE', 'Logitech', 'unit', 2200.00, 'Wireless presenter for meetings and training.'),
    ('Wireless', 'Wireless Headset', 'HW-WIRELESS-HEADSET', 'Jabra', 'unit', 7800.00, 'Wireless headset for calls and collaboration.'),
    ('Wireless', 'Wireless Charging Dock', 'HW-WIRELESS-DOCK', 'Anker', 'unit', 3600.00, 'Multi-device wireless charging dock.'),
    ('Printer', 'HP Color LaserJet Pro', 'HW-PRINTER-HP-COLOR', 'HP', 'unit', 28500.00, 'Color laser printer for departmental offices.'),
    ('Printer', 'Brother Mono Laser Printer', 'HW-PRINTER-BROTHER', 'Brother', 'unit', 14500.00, 'Fast monochrome laser printer with duplex support.'),
    ('Printer', 'Canon Multifunction Printer', 'HW-PRINTER-CANON-MFP', 'Canon', 'unit', 21500.00, 'Print, scan, and copy multifunction device.'),
    ('Printer', 'Epson EcoTank Printer', 'HW-PRINTER-EPSON', 'Epson', 'unit', 17500.00, 'High-yield ink tank printer for busy teams.'),
    ('Furniture', 'Adjustable Standing Desk', 'FURN-DESK-STANDING', 'Steelcase', 'unit', 42000.00, 'Electric height-adjustable workstation.'),
    ('Furniture', 'Executive Office Desk', 'FURN-DESK-EXEC', 'Steelcase', 'unit', 36000.00, 'Spacious executive desk for private offices.'),
    ('Furniture', 'Mobile Filing Cabinet', 'FURN-FILING-MOBILE', 'Godrej', 'unit', 8500.00, 'Lockable mobile storage for documents.'),
    ('Furniture', 'Conference Room Table', 'FURN-TABLE-CONF', 'Godrej', 'unit', 55000.00, 'Large conference table for team meetings.')
) AS p(category_name, product_name, sku, brand, unit, price, description)
JOIN category c ON lower(c.category_name) = lower(p.category_name)
JOIN supplier s ON s.supplier_code = CASE
    WHEN p.brand = 'Microsoft' THEN 'SUP-MICROSOFT'
    WHEN p.brand = 'HP' THEN 'SUP-DELL'
    ELSE 'SUP-DELL'
END
WHERE NOT EXISTS (SELECT 1 FROM product existing WHERE existing.sku = p.sku);