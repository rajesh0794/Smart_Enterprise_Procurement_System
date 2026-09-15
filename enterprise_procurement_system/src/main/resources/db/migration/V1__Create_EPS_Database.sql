
-- Enterprise Procurement System (EPS) - Schema V1
-- Migration: V1__init_eps_schema.sql
-- Target: PostgreSQL 13+ (Spring Boot / Flyway compatible)
-- Note: ApprovalHierarchy table removed. Approvals are recorded directly
--       in approval_history against a purchase_request.
CREATE TABLE organization (
                              organization_id   BIGSERIAL PRIMARY KEY,
                              organization_name VARCHAR(150) NOT NULL,
                              organization_code VARCHAR(30) UNIQUE,
                              email             VARCHAR(150),
                              phone             VARCHAR(20),
                              website           VARCHAR(200),
                              address           VARCHAR(255),
                              city              VARCHAR(100),
                              state             VARCHAR(100),
                              country           VARCHAR(100),
                              postal_code       VARCHAR(20),
                              logo_url          VARCHAR(255),
                              status            VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
                              created_at        TIMESTAMP NOT NULL DEFAULT now(),
                              updated_at        TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 2. department
-- ---------------------------------------------------------------------
CREATE TABLE department (
                            department_id   BIGSERIAL PRIMARY KEY,
                            organization_id BIGINT NOT NULL REFERENCES organization(organization_id),
                            department_name VARCHAR(150) NOT NULL,
                            department_code VARCHAR(30),
                            manager_id      BIGINT,               -- FK to user, added after user table exists
                            description     VARCHAR(255),
                            status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
                            created_at      TIMESTAMP NOT NULL DEFAULT now(),
                            updated_at      TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 3. role
-- ---------------------------------------------------------------------
CREATE TABLE role (
                      role_id     BIGSERIAL PRIMARY KEY,
                      role_name   VARCHAR(100) NOT NULL UNIQUE,
                      description VARCHAR(255),
                      created_at  TIMESTAMP NOT NULL DEFAULT now(),
                      updated_at  TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 4. permission
-- ---------------------------------------------------------------------
CREATE TABLE permission (
                            permission_id   BIGSERIAL PRIMARY KEY,
                            permission_name VARCHAR(100) NOT NULL,
                            module          VARCHAR(100),
                            description     VARCHAR(255),
                            created_at      TIMESTAMP NOT NULL DEFAULT now(),
                            updated_at      TIMESTAMP NOT NULL DEFAULT now()
);

-- Join table for role <-> permission (many-to-many, implied by the model)
CREATE TABLE role_permission (
                                 role_id       BIGINT NOT NULL REFERENCES role(role_id),
                                 permission_id BIGINT NOT NULL REFERENCES permission(permission_id),
                                 PRIMARY KEY (role_id, permission_id)
);

-- ---------------------------------------------------------------------
-- 5. "user"  (quoted: user is a reserved word in PostgreSQL)
-- ---------------------------------------------------------------------
CREATE TABLE "user" (
                        user_id         BIGSERIAL PRIMARY KEY,
                        organization_id BIGINT NOT NULL REFERENCES organization(organization_id),
                        department_id   BIGINT REFERENCES department(department_id),
                        role_id         BIGINT NOT NULL REFERENCES role(role_id),
                        employee_code   VARCHAR(30),
                        first_name      VARCHAR(100) NOT NULL,
                        last_name       VARCHAR(100),
                        email           VARCHAR(150) NOT NULL UNIQUE,
                        phone           VARCHAR(20),
                        password        VARCHAR(255) NOT NULL,
                        designation     VARCHAR(100),
                        profile_image   VARCHAR(255),
                        status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
                        last_login      TIMESTAMP,
                        created_at      TIMESTAMP NOT NULL DEFAULT now(),
                        updated_at      TIMESTAMP NOT NULL DEFAULT now()
);

-- Now that "user" exists, wire up the deferred manager_id FK on department
ALTER TABLE department
    ADD CONSTRAINT fk_department_manager
        FOREIGN KEY (manager_id) REFERENCES "user"(user_id);

-- ---------------------------------------------------------------------
-- 6. category
-- ---------------------------------------------------------------------
CREATE TABLE category (
                          category_id   BIGSERIAL PRIMARY KEY,
                          category_name VARCHAR(100) NOT NULL,
                          description   VARCHAR(255),
                          status        VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
                          created_at    TIMESTAMP NOT NULL DEFAULT now(),
                          updated_at    TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 7. product
-- ---------------------------------------------------------------------
CREATE TABLE product (
                         product_id     BIGSERIAL PRIMARY KEY,
                         category_id    BIGINT NOT NULL REFERENCES category(category_id),
                         product_name   VARCHAR(150) NOT NULL,
                         sku            VARCHAR(50) UNIQUE,
                         brand          VARCHAR(100),
                         unit           VARCHAR(30),
                         price          NUMERIC(14,2) NOT NULL DEFAULT 0,
                         description    VARCHAR(500),
                         minimum_stock  INT DEFAULT 0,
                         maximum_stock  INT,
                         reorder_level  INT DEFAULT 0,
                         status         VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
                         created_at     TIMESTAMP NOT NULL DEFAULT now(),
                         updated_at     TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 8. product_image
-- ---------------------------------------------------------------------
CREATE TABLE product_image (
                               image_id   BIGSERIAL PRIMARY KEY,
                               product_id BIGINT NOT NULL REFERENCES product(product_id) ON DELETE CASCADE,
                               image_url  VARCHAR(255) NOT NULL,
                               is_primary BOOLEAN NOT NULL DEFAULT false,
                               created_at TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 9. warehouse
-- ---------------------------------------------------------------------
CREATE TABLE warehouse (
                           warehouse_id   BIGSERIAL PRIMARY KEY,
                           warehouse_name VARCHAR(150) NOT NULL,
                           warehouse_code VARCHAR(30),
                           location       VARCHAR(255),
                           manager_id     BIGINT REFERENCES "user"(user_id),
                           phone          VARCHAR(20),
                           status         VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
                           created_at     TIMESTAMP NOT NULL DEFAULT now(),
                           updated_at     TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 10. inventory
-- ---------------------------------------------------------------------
CREATE TABLE inventory (
                           inventory_id        BIGSERIAL PRIMARY KEY,
                           warehouse_id        BIGINT NOT NULL REFERENCES warehouse(warehouse_id),
                           product_id          BIGINT NOT NULL REFERENCES product(product_id),
                           available_quantity  INT NOT NULL DEFAULT 0,
                           reserved_quantity   INT NOT NULL DEFAULT 0,
                           damaged_quantity    INT NOT NULL DEFAULT 0,
                           reorder_level       INT DEFAULT 0,
                           last_stock_update   TIMESTAMP,
                           created_at          TIMESTAMP NOT NULL DEFAULT now(),
                           updated_at          TIMESTAMP NOT NULL DEFAULT now(),
                           UNIQUE (warehouse_id, product_id)
);

-- ---------------------------------------------------------------------
-- 11. supplier
-- ---------------------------------------------------------------------
CREATE TABLE supplier (
                          supplier_id   BIGSERIAL PRIMARY KEY,
                          supplier_name VARCHAR(150) NOT NULL,
                          supplier_code VARCHAR(30),
                          email         VARCHAR(150),
                          phone         VARCHAR(20),
                          gst_number    VARCHAR(30),
                          tax_number    VARCHAR(30),
                          address       VARCHAR(255),
                          city          VARCHAR(100),
                          state         VARCHAR(100),
                          country       VARCHAR(100),
                          postal_code   VARCHAR(20),
                          rating        NUMERIC(3,2),
                          status        VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
                          created_at    TIMESTAMP NOT NULL DEFAULT now(),
                          updated_at    TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 12. supplier_contact
-- ---------------------------------------------------------------------
CREATE TABLE supplier_contact (
                                  contact_id  BIGSERIAL PRIMARY KEY,
                                  supplier_id BIGINT NOT NULL REFERENCES supplier(supplier_id) ON DELETE CASCADE,
                                  contact_name VARCHAR(100) NOT NULL,
                                  designation  VARCHAR(100),
                                  email        VARCHAR(150),
                                  phone        VARCHAR(20),
                                  mobile       VARCHAR(20),
                                  is_primary   BOOLEAN NOT NULL DEFAULT false,
                                  created_at   TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 13. purchase_request
-- ---------------------------------------------------------------------
CREATE TABLE purchase_request (
                                  request_id      BIGSERIAL PRIMARY KEY,
                                  request_number  VARCHAR(30) UNIQUE NOT NULL,
                                  requested_by    BIGINT NOT NULL REFERENCES "user"(user_id),
                                  department_id   BIGINT NOT NULL REFERENCES department(department_id),
                                  request_date    DATE NOT NULL DEFAULT CURRENT_DATE,
                                  required_date   DATE,
                                  priority        VARCHAR(20) DEFAULT 'NORMAL',
                                  status          VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL',
                                  remarks         VARCHAR(500),
                                  created_at      TIMESTAMP NOT NULL DEFAULT now(),
                                  updated_at      TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 14. purchase_request_item
-- ---------------------------------------------------------------------
CREATE TABLE purchase_request_item (
                                       item_id         BIGSERIAL PRIMARY KEY,
                                       request_id      BIGINT NOT NULL REFERENCES purchase_request(request_id) ON DELETE CASCADE,
                                       product_id      BIGINT NOT NULL REFERENCES product(product_id),
                                       quantity        INT NOT NULL CHECK (quantity > 0),
                                       estimated_price NUMERIC(14,2),
                                       remarks         VARCHAR(255),
                                       created_at      TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 15. approval_history
--     (ApprovalHierarchy removed - approval_level is captured directly
--      per approval event; enforcement of who-can-approve-what-level
--      is handled in application logic, not a separate config table.)
-- ---------------------------------------------------------------------
CREATE TABLE approval_history (
                                  approval_history_id BIGSERIAL PRIMARY KEY,
                                  request_id          BIGINT NOT NULL REFERENCES purchase_request(request_id) ON DELETE CASCADE,
                                  approved_by          BIGINT NOT NULL REFERENCES "user"(user_id),
                                  approval_level       INT NOT NULL,
                                  status               VARCHAR(20) NOT NULL,   -- APPROVED / REJECTED
                                  comments             VARCHAR(500),
                                  approved_at          TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 16. purchase_order
-- ---------------------------------------------------------------------
CREATE TABLE purchase_order (
                                po_id                  BIGSERIAL PRIMARY KEY,
                                po_number              VARCHAR(30) UNIQUE NOT NULL,
                                supplier_id            BIGINT NOT NULL REFERENCES supplier(supplier_id),
                                request_id             BIGINT REFERENCES purchase_request(request_id),
                                order_date             DATE NOT NULL DEFAULT CURRENT_DATE,
                                expected_delivery_date DATE,
                                total_amount           NUMERIC(14,2) NOT NULL DEFAULT 0,
                                tax_amount             NUMERIC(14,2) DEFAULT 0,
                                discount               NUMERIC(14,2) DEFAULT 0,
                                grand_total            NUMERIC(14,2) NOT NULL DEFAULT 0,
                                status                 VARCHAR(30) NOT NULL DEFAULT 'CREATED',
                                created_at             TIMESTAMP NOT NULL DEFAULT now(),
                                updated_at             TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 17. purchase_order_item
-- ---------------------------------------------------------------------
CREATE TABLE purchase_order_item (
                                     po_item_id BIGSERIAL PRIMARY KEY,
                                     po_id      BIGINT NOT NULL REFERENCES purchase_order(po_id) ON DELETE CASCADE,
                                     product_id BIGINT NOT NULL REFERENCES product(product_id),
                                     quantity   INT NOT NULL CHECK (quantity > 0),
                                     unit_price NUMERIC(14,2) NOT NULL,
                                     tax        NUMERIC(14,2) DEFAULT 0,
                                     discount   NUMERIC(14,2) DEFAULT 0,
                                     subtotal   NUMERIC(14,2) NOT NULL
);

-- ---------------------------------------------------------------------
-- 18. goods_receipt
-- ---------------------------------------------------------------------
CREATE TABLE goods_receipt (
                               grn_id        BIGSERIAL PRIMARY KEY,
                               grn_number    VARCHAR(30) UNIQUE NOT NULL,
                               po_id         BIGINT NOT NULL REFERENCES purchase_order(po_id),
                               received_by   BIGINT NOT NULL REFERENCES "user"(user_id),
                               received_date DATE NOT NULL DEFAULT CURRENT_DATE,
                               remarks       VARCHAR(500),
                               status        VARCHAR(20) NOT NULL DEFAULT 'RECEIVED'
);

-- ---------------------------------------------------------------------
-- 19. goods_receipt_item
-- ---------------------------------------------------------------------
CREATE TABLE goods_receipt_item (
                                    grn_item_id       BIGSERIAL PRIMARY KEY,
                                    grn_id            BIGINT NOT NULL REFERENCES goods_receipt(grn_id) ON DELETE CASCADE,
                                    product_id        BIGINT NOT NULL REFERENCES product(product_id),
                                    ordered_quantity  INT NOT NULL,
                                    received_quantity INT NOT NULL,
                                    accepted_quantity INT NOT NULL DEFAULT 0,
                                    rejected_quantity INT NOT NULL DEFAULT 0
);

-- ---------------------------------------------------------------------
-- 20. invoice
-- ---------------------------------------------------------------------
CREATE TABLE invoice (
                         invoice_id     BIGSERIAL PRIMARY KEY,
                         supplier_id    BIGINT NOT NULL REFERENCES supplier(supplier_id),
                         po_id          BIGINT REFERENCES purchase_order(po_id),
                         invoice_number VARCHAR(30) UNIQUE NOT NULL,
                         invoice_date   DATE NOT NULL DEFAULT CURRENT_DATE,
                         subtotal       NUMERIC(14,2) NOT NULL DEFAULT 0,
                         tax            NUMERIC(14,2) DEFAULT 0,
                         discount       NUMERIC(14,2) DEFAULT 0,
                         total_amount   NUMERIC(14,2) NOT NULL DEFAULT 0,
                         status         VARCHAR(20) NOT NULL DEFAULT 'PENDING',
                         created_at     TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 21. invoice_item
-- ---------------------------------------------------------------------
CREATE TABLE invoice_item (
                              invoice_item_id BIGSERIAL PRIMARY KEY,
                              invoice_id      BIGINT NOT NULL REFERENCES invoice(invoice_id) ON DELETE CASCADE,
                              product_id      BIGINT NOT NULL REFERENCES product(product_id),
                              quantity        INT NOT NULL,
                              price           NUMERIC(14,2) NOT NULL,
                              tax             NUMERIC(14,2) DEFAULT 0,
                              subtotal        NUMERIC(14,2) NOT NULL
);

-- ---------------------------------------------------------------------
-- 22. payment
-- ---------------------------------------------------------------------
CREATE TABLE payment (
                         payment_id         BIGSERIAL PRIMARY KEY,
                         invoice_id         BIGINT NOT NULL REFERENCES invoice(invoice_id),
                         payment_reference  VARCHAR(50),
                         payment_method     VARCHAR(30),
                         payment_date       DATE NOT NULL DEFAULT CURRENT_DATE,
                         amount             NUMERIC(14,2) NOT NULL,
                         payment_status     VARCHAR(20) NOT NULL DEFAULT 'PAID',
                         remarks            VARCHAR(255)
);

-- ---------------------------------------------------------------------
-- 23. stock_movement
-- ---------------------------------------------------------------------
CREATE TABLE stock_movement (
                                movement_id     BIGSERIAL PRIMARY KEY,
                                warehouse_id    BIGINT NOT NULL REFERENCES warehouse(warehouse_id),
                                product_id      BIGINT NOT NULL REFERENCES product(product_id),
                                movement_type   VARCHAR(10) NOT NULL,   -- IN / OUT
                                quantity        INT NOT NULL,
                                reference_type  VARCHAR(50),            -- e.g. GOODS_RECEIPT, SALE, ADJUSTMENT
                                reference_id    BIGINT,
                                performed_by    BIGINT NOT NULL REFERENCES "user"(user_id),
                                movement_date   TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 24. attachment
-- ---------------------------------------------------------------------
CREATE TABLE attachment (
                            attachment_id BIGSERIAL PRIMARY KEY,
                            module_name   VARCHAR(50) NOT NULL,     -- e.g. PURCHASE_REQUEST, PURCHASE_ORDER, INVOICE
                            reference_id  BIGINT NOT NULL,
                            file_name     VARCHAR(255) NOT NULL,
                            file_type     VARCHAR(50),
                            file_size     BIGINT,
                            file_url      VARCHAR(255) NOT NULL,
                            uploaded_by   BIGINT NOT NULL REFERENCES "user"(user_id),
                            uploaded_at   TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_user_department ON "user"(department_id);
CREATE INDEX idx_user_role ON "user"(role_id);
CREATE INDEX idx_product_category ON product(category_id);
CREATE INDEX idx_inventory_product ON inventory(product_id);
CREATE INDEX idx_inventory_warehouse ON inventory(warehouse_id);
CREATE INDEX idx_pr_department ON purchase_request(department_id);
CREATE INDEX idx_pr_requested_by ON purchase_request(requested_by);
CREATE INDEX idx_pri_request ON purchase_request_item(request_id);
CREATE INDEX idx_approval_history_request ON approval_history(request_id);
CREATE INDEX idx_po_supplier ON purchase_order(supplier_id);
CREATE INDEX idx_po_request ON purchase_order(request_id);
CREATE INDEX idx_poi_po ON purchase_order_item(po_id);
CREATE INDEX idx_grn_po ON goods_receipt(po_id);
CREATE INDEX idx_grni_grn ON goods_receipt_item(grn_id);
CREATE INDEX idx_invoice_supplier ON invoice(supplier_id);
CREATE INDEX idx_invoice_po ON invoice(po_id);
CREATE INDEX idx_invoice_item_invoice ON invoice_item(invoice_id);
CREATE INDEX idx_payment_invoice ON payment(invoice_id);
CREATE INDEX idx_stock_movement_product ON stock_movement(product_id);
CREATE INDEX idx_stock_movement_warehouse ON stock_movement(warehouse_id);
CREATE INDEX idx_attachment_module_ref ON attachment(module_name, reference_id);