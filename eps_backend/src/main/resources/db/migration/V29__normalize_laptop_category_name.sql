-- Keep the API category label consistent with the frontend.
UPDATE category
SET category_name = 'Laptops',
    updated_at = now()
WHERE lower(category_name) = 'laptop';

INSERT INTO category (category_name, description, status)
SELECT 'Laptops', 'Portable computers', 'ACTIVE'
WHERE NOT EXISTS (
    SELECT 1 FROM category WHERE lower(category_name) = 'laptop'
       OR lower(category_name) = 'laptops'
);