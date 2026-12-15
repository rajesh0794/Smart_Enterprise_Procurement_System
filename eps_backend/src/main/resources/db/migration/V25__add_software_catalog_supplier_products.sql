-- Add supplier ownership to catalog products and seed software catalogue data.
ALTER TABLE product
    ADD COLUMN supplier_id BIGINT REFERENCES supplier(supplier_id);

INSERT INTO supplier (supplier_name, supplier_code, email, password, phone, country, status)
SELECT s.supplier_name, s.supplier_code, s.email, 'supplier123', s.phone, 'India', 'ACTIVE'
FROM (VALUES
    ('Microsoft India', 'SUP-MICROSOFT', 'sales@microsoft.eps', '+91-8000000011'),
    ('Adobe India', 'SUP-ADOBE', 'sales@adobe.eps', '+91-8000000012'),
    ('Atlassian India', 'SUP-ATLASSIAN', 'sales@atlassian.eps', '+91-8000000013'),
    ('Zoho Corporation', 'SUP-ZOHO', 'sales@zoho.eps', '+91-8000000014'),
    ('Slack Technologies', 'SUP-SLACK', 'sales@slack.eps', '+91-8000000015')
) AS s(supplier_name, supplier_code, email, phone)
WHERE NOT EXISTS (
    SELECT 1 FROM supplier existing WHERE existing.supplier_code = s.supplier_code
);

INSERT INTO category (category_name, description, status)
SELECT 'Software', 'Business software and cloud subscriptions', 'ACTIVE'
WHERE NOT EXISTS (SELECT 1 FROM category WHERE lower(category_name) = 'software');

INSERT INTO product (category_id, supplier_id, product_name, sku, brand, unit, price, description, minimum_stock, reorder_level, status, verified)
SELECT c.category_id, s.supplier_id, p.product_name, p.sku, p.brand, p.unit, p.price, p.description, 1, 1, 'ACTIVE', true
FROM (VALUES
    ('Microsoft 365 Business Standard', 'SW-MS-365-BS', 'Microsoft', 'user / month', 1250.00, 'Office apps, business email, Teams, and cloud storage.'),
    ('Microsoft 365 Business Premium', 'SW-MS-365-BP', 'Microsoft', 'user / month', 2200.00, 'Business Premium productivity and security suite.'),
    ('Windows 11 Pro License', 'SW-MS-W11-PRO', 'Microsoft', 'license', 16500.00, 'Professional desktop operating system license.'),
    ('Adobe Creative Cloud Pro', 'SW-ADOBE-CC', 'Adobe', 'user / month', 5200.00, 'Creative applications for design, video, and publishing.'),
    ('Adobe Acrobat Pro', 'SW-ADOBE-ACRO', 'Adobe', 'user / month', 1450.00, 'PDF creation, editing, signing, and document workflows.'),
    ('Adobe Illustrator', 'SW-ADOBE-ILLU', 'Adobe', 'user / month', 2100.00, 'Vector graphics and illustration software.'),
    ('Jira Software Standard', 'SW-JIRA-STD', 'Atlassian', 'user / month', 950.00, 'Project tracking and agile delivery management.'),
    ('Confluence Standard', 'SW-CONFLUENCE', 'Atlassian', 'user / month', 700.00, 'Team documentation and knowledge management.'),
    ('Jira Service Management', 'SW-JIRA-SM', 'Atlassian', 'agent / month', 1450.00, 'IT service management and support workflows.'),
    ('Zoho Books Professional', 'SW-ZOHO-BOOKS', 'Zoho', 'organization / month', 1800.00, 'Online accounting and finance operations.'),
    ('Zoho CRM Enterprise', 'SW-ZOHO-CRM', 'Zoho', 'user / month', 2800.00, 'Customer relationship and sales pipeline management.'),
    ('Zoho People Professional', 'SW-ZOHO-PEOPLE', 'Zoho', 'employee / month', 500.00, 'Employee records, leave, and HR workflows.'),
    ('Slack Pro', 'SW-SLACK-PRO', 'Slack', 'user / month', 900.00, 'Team messaging, channels, and collaboration.'),
    ('Slack Business Plus', 'SW-SLACK-BP', 'Slack', 'user / month', 1550.00, 'Enterprise collaboration with advanced administration.'),
    ('Slack Enterprise Grid', 'SW-SLACK-EG', 'Slack', 'user / month', 2600.00, 'Enterprise-wide workspaces and governance controls.')
) AS p(product_name, sku, brand, unit, price, description)
JOIN category c ON lower(c.category_name) = 'software'
JOIN supplier s ON s.supplier_code = CASE
    WHEN p.brand = 'Microsoft' THEN 'SUP-MICROSOFT'
    WHEN p.brand = 'Adobe' THEN 'SUP-ADOBE'
    WHEN p.brand = 'Atlassian' THEN 'SUP-ATLASSIAN'
    WHEN p.brand = 'Zoho' THEN 'SUP-ZOHO'
    ELSE 'SUP-SLACK'
END
WHERE NOT EXISTS (SELECT 1 FROM product existing WHERE existing.sku = p.sku);

UPDATE product p
SET supplier_id = s.supplier_id
FROM supplier s
WHERE p.sku = 'DELL-LAT-5440'
  AND s.supplier_code = 'SUP-DELL'
  AND p.supplier_id IS NULL;