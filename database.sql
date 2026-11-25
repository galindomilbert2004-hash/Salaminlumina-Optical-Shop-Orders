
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

CREATE TABLE users (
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

CREATE TABLE patients (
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

CREATE TABLE eye_prescriptions (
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

CREATE TABLE eyeglass_orders (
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

CREATE TABLE payments (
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

CREATE INDEX idx_patient_name
ON patients(last_name, first_name);

CREATE INDEX idx_prescription_patient
ON eye_prescriptions(patient_id);

CREATE INDEX idx_order_patient
ON eyeglass_orders(patient_id);

CREATE INDEX idx_order_status
ON eyeglass_orders(status);

CREATE INDEX idx_payment_order
ON payments(order_id);

-- =====================================================
-- TRIGGERS
-- Prevent payments from exceeding the order total.
-- PHP must still validate all user input and roles.
-- =====================================================

DELIMITER //

CREATE TRIGGER before_payment_insert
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

CREATE TRIGGER before_payment_update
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
-- Sample password for both accounts: password
-- Change these credentials before real deployment.
-- =====================================================

INSERT INTO users
(full_name, username, password_hash, role)
VALUES
('Dr. Maria Santos', 'optometrist1',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'optometrist'),

('John Reyes', 'frontdesk1',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'front_desk');

-- =====================================================
-- SAMPLE DATA 2: PATIENTS
-- =====================================================

INSERT INTO patients
(first_name, last_name, date_of_birth, sex, phone, address)
VALUES
('Juan', 'Dela Cruz', '2000-05-15', 'Male',
 '09171234567', 'Sta. Lumina'),

('Ana', 'Reyes', '1998-08-20', 'Female',
 '09181234567', 'Sta. Lumina'),

('Mark', 'Santos', '2002-03-10', 'Male',
 '09191234567', 'Sta. Lumina');

-- =====================================================
-- SAMPLE DATA 3: EYE PRESCRIPTIONS
-- =====================================================

INSERT INTO eye_prescriptions
(patient_id, optometrist_id,
 right_sphere, right_cylinder, right_axis,
 left_sphere, left_cylinder, left_axis,
 pd, prescription_date, notes)
VALUES
(1, 1, -1.50, -0.50, 180, -1.25, -0.25, 175,
 63.00, '2026-11-01', 'Regular prescription'),

(2, 1, -2.00, -0.75, 170, -1.75, -0.50, 165,
 62.00, '2026-11-02', 'Needs anti-reflective coating'),

(3, 1, -0.75, -0.25, 180, -1.00, -0.25, 175,
 64.00, '2026-11-03', 'Routine eye examination');

-- =====================================================
-- SAMPLE DATA 4: EYEGLASS ORDERS
-- =====================================================

INSERT INTO eyeglass_orders
(patient_id, prescription_id, frame_description,
 lens_type, order_date, due_date, status, total_amount)
VALUES
(1, 1, 'Black rectangular frame', 'Single Vision',
 '2026-11-10', '2026-11-20', 'ready_for_pickup', 3500.00),

(2, 2, 'Gold round frame', 'Anti-Reflective',
 '2026-11-11', '2026-11-25', 'processing', 4500.00),

(3, 3, 'Silver metal frame', 'Single Vision',
 '2026-11-12', '2026-11-26', 'pending', 3000.00);

-- =====================================================
-- SAMPLE DATA 5: PAYMENTS
-- =====================================================

INSERT INTO payments
(order_id, amount, payment_date, payment_method)
VALUES
(1, 1000.00, '2026-11-10 09:00:00', 'cash'),
(1, 500.00, '2026-11-12 10:00:00', 'gcash'),
(2, 2000.00, '2026-11-11 11:00:00', 'cash'),
(3, 3000.00, '2026-11-12 13:00:00', 'card');

-- =====================================================
-- VIEW 1: ORDER BALANCES
-- Calculates amount paid and remaining balance
-- using actual payment records.
-- =====================================================

CREATE VIEW order_balances AS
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

CREATE VIEW ready_for_pickup_orders AS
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
