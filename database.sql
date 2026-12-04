
-- =====================================================
-- SYSTEM: SalaminLumina: Optical Shop Orders
-- DEVELOPER: Milbert Galindo (BSIT-3A)
-- ACTIVITY 3: DATABASE
-- DATABASE: salaminlumina_db
-- =====================================================

CREATE DATABASE IF NOT EXISTS salaminlumina_db;
USE salaminlumina_db;

-- =====================================================
-- TABLE 1: USERS
-- Stores optometrists and front desk accounts
-- =====================================================

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('optometrist', 'front_desk') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- TABLE 2: PATIENTS
-- Stores patient personal information
-- =====================================================

CREATE TABLE IF NOT EXISTS patients (
    id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE NOT NULL,
    sex ENUM('Male', 'Female', 'Other') NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- TABLE 3: EYE PRESCRIPTIONS
-- Only optometrists are allowed to manage prescriptions.
-- PHP must enforce this role restriction.
-- =====================================================

CREATE TABLE IF NOT EXISTS eye_prescriptions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    optometrist_id INT NOT NULL,
    right_sphere DECIMAL(5,2) NOT NULL,
    right_cylinder DECIMAL(5,2) NOT NULL,
    right_axis SMALLINT,
    left_sphere DECIMAL(5,2) NOT NULL,
    left_cylinder DECIMAL(5,2) NOT NULL,
    left_axis SMALLINT,
    pd DECIMAL(5,2),
    prescription_date DATE NOT NULL,
    notes TEXT,

    CONSTRAINT fk_prescription_patient
        FOREIGN KEY (patient_id)
        REFERENCES patients(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_prescription_optometrist
        FOREIGN KEY (optometrist_id)
        REFERENCES users(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);

-- =====================================================
-- TABLE 4: EYEGLASS ORDERS
-- Stores eyeglass orders and their total amounts.
-- Amount paid and balance due are calculated from
-- actual payment records, not manually stored.
-- =====================================================

CREATE TABLE IF NOT EXISTS eyeglass_orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    prescription_id INT NOT NULL,
    frame_description VARCHAR(255) NOT NULL,
    lens_type VARCHAR(100) NOT NULL,
    order_date DATE NOT NULL,
    due_date DATE,
    status ENUM(
        'pending',
        'processing',
        'ready_for_pickup',
        'completed',
        'cancelled'
    ) NOT NULL DEFAULT 'pending',
    total_amount DECIMAL(10,2) NOT NULL,

    CONSTRAINT chk_order_total
        CHECK (total_amount > 0),

    CONSTRAINT fk_order_patient
        FOREIGN KEY (patient_id)
        REFERENCES patients(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_order_prescription
        FOREIGN KEY (prescription_id)
        REFERENCES eye_prescriptions(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);

-- =====================================================
-- TABLE 5: PAYMENTS
-- Stores payment transactions for each eyeglass order.
-- =====================================================

CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    payment_method ENUM('cash', 'gcash', 'card') NOT NULL,

    CONSTRAINT chk_payment_amount
        CHECK (amount > 0),

    CONSTRAINT fk_payment_order
        FOREIGN KEY (order_id)
        REFERENCES eyeglass_orders(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);

-- =====================================================
-- INDEXES
-- Improve searching and filtering
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_patient_name ON patients(last_name, first_name);
CREATE INDEX IF NOT EXISTS idx_prescription_patient ON eye_prescriptions(patient_id);
CREATE INDEX IF NOT EXISTS idx_order_patient ON eyeglass_orders(patient_id);
CREATE INDEX IF NOT EXISTS idx_order_status ON eyeglass_orders(status);
CREATE INDEX IF NOT EXISTS idx_payment_order ON payments(order_id);

-- =====================================================
-- TRIGGERS
-- Prevent payments from exceeding the order total.
-- PHP must still validate all user input and roles.
-- =====================================================

DELIMITER //

CREATE OR REPLACE TRIGGER before_payment_insert
BEFORE INSERT ON payments
FOR EACH ROW
BEGIN
    DECLARE order_total DECIMAL(10,2);
    DECLARE current_paid DECIMAL(10,2);

    SELECT total_amount
    INTO order_total
    FROM eyeglass_orders
    WHERE id = NEW.order_id;

    SELECT COALESCE(SUM(amount), 0)
    INTO current_paid
    FROM payments
    WHERE order_id = NEW.order_id;

    IF NEW.amount > (order_total - current_paid) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Payment exceeds remaining balance.';
    END IF;
END//

CREATE OR REPLACE TRIGGER before_payment_update
BEFORE UPDATE ON payments
FOR EACH ROW
BEGIN
    DECLARE order_total DECIMAL(10,2);
    DECLARE current_paid DECIMAL(10,2);

    SELECT total_amount
    INTO order_total
    FROM eyeglass_orders
    WHERE id = NEW.order_id;

    SELECT COALESCE(SUM(amount), 0)
    INTO current_paid
    FROM payments
    WHERE order_id = NEW.order_id
      AND id <> OLD.id;

    IF NEW.amount > (order_total - current_paid) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Payment exceeds remaining balance.';
    END IF;
END//

DELIMITER ;
-- =====================================================
-- SAMPLE DATA 1: USERS
-- Optometrist demo password: admin123
-- Front Desk demo password: tester123
-- =====================================================

INSERT INTO users
(full_name, username, password_hash, role)
VALUES
('Milbert A. Galindo', 'optometrist1',
 '$2y$10$8bl5AES.VJqq317TgfYlMe.y1kWUTJwC8xJYNCsUz4NPq6ZUbiKQe',
 'optometrist'),

('Augostine E. Suan', 'frontdesk1',
 '$2y$10$dxIewyf4HhKMOBDiav4UPOqOXtabHkuLt70QII4u1Oe9243AaV9d.',
 'front_desk')
ON DUPLICATE KEY UPDATE
username = VALUES(username);

-- =====================================================
-- VIEW 1: ORDER BALANCES
-- Calculates amount paid and remaining balance
-- using actual payment records.
-- =====================================================

CREATE OR REPLACE VIEW order_balances AS
SELECT
    o.id AS order_id,
    o.patient_id,
    CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
    o.frame_description,
    o.lens_type,
    o.status,
    o.total_amount,
    COALESCE(SUM(pay.amount), 0) AS amount_paid,
    o.total_amount - COALESCE(SUM(pay.amount), 0) AS balance_due
FROM eyeglass_orders o
JOIN patients p ON o.patient_id = p.id
LEFT JOIN payments pay ON o.id = pay.order_id
GROUP BY
    o.id,
    o.patient_id,
    p.first_name,
    p.last_name,
    o.frame_description,
    o.lens_type,
    o.status,
    o.total_amount;

-- =====================================================
-- VIEW 2: READY FOR PICKUP ORDERS
-- Displays only orders ready for pickup.
-- Includes their remaining balances.
-- =====================================================

CREATE OR REPLACE VIEW ready_for_pickup_orders AS
SELECT *
FROM order_balances
WHERE status = 'ready_for_pickup';

-- =====================================================
-- TEST 1: PASS
-- Expected:
-- Order 1 = Total 3500, Paid 1500, Balance 2000
-- =====================================================

SELECT * FROM order_balances;

-- =====================================================
-- TEST 2: PASS
-- Expected: Only Order 1 appears.
-- =====================================================

SELECT * FROM ready_for_pickup_orders;

-- =====================================================
-- TEST 3: FAIL
-- Uncomment the following statement to test the
-- payment validation trigger.
-- Order 1 has only 2000 remaining.
-- A payment of 2500 must be rejected.
-- =====================================================

-- INSERT INTO payments
-- (order_id, amount, payment_method)
-- VALUES (1, 2500.00, 'cash');

-- =====================================================
-- END OF DATABASE
-- =====================================================
