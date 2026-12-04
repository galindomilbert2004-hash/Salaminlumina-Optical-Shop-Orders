
<?php
require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

// GET: Both authenticated roles can view orders.
if ($method === 'GET') {
    require_patient_access();

    $id = (int)($_GET['id'] ?? 0);

    $sql = "
        SELECT
            o.id,
            o.patient_id,
            o.prescription_id,
            o.frame_description,
            o.lens_type,
            o.order_date,
            o.due_date,
            o.status,
            o.total_amount,
            COALESCE(SUM(p.amount), 0) AS amount_paid,
            o.total_amount - COALESCE(SUM(p.amount), 0) AS balance_due
        FROM eyeglass_orders o
        LEFT JOIN payments p ON p.order_id = o.id
    ";

    if ($id > 0) {
        $sql .= " WHERE o.id = ? GROUP BY o.id";

        $stmt = db()->prepare($sql);
        $stmt->execute([$id]);

        $order = $stmt->fetch();

        if (!$order) {
            json_out(['error' => 'Order not found.'], 404);
        }

        json_out(['order' => $order]);
    }

    $sql .= " GROUP BY o.id ORDER BY o.id DESC";

    $stmt = db()->query($sql);

    json_out(['orders' => $stmt->fetchAll()]);
}

// POST: Front desk creates orders.
if ($method === 'POST') {
    require_front_desk();

    $data = json_in();

    $patient_id = (int)($data['patient_id'] ?? 0);
    $prescription_id = (int)($data['prescription_id'] ?? 0);
    $frame = trim($data['frame_description'] ?? '');
    $lens = trim($data['lens_type'] ?? '');
    $order_date = $data['order_date'] ?? '';
    $due_date = $data['due_date'] ?? null;
    $total = $data['total_amount'] ?? null;

    if (
        $patient_id <= 0 ||
        $prescription_id <= 0 ||
        $frame === '' ||
        $lens === '' ||
        $order_date === '' ||
        !is_numeric($total) ||
        (float)$total <= 0
    ) {
        json_out(['error' => 'Please provide all required fields and a valid total amount.'], 422);
    }


    // Verify that the selected prescription belongs to the selected patient.
    $prescriptionCheck = db()->prepare(
        'SELECT id FROM eye_prescriptions
         WHERE id = ? AND patient_id = ?'
    );

    $prescriptionCheck->execute([
        $prescription_id,
        $patient_id
    ]);

    if (!$prescriptionCheck->fetch()) {
        json_out([
            'error' => 'The selected prescription does not belong to this patient.'
        ], 422);
    }


    $stmt = db()->prepare(
        "INSERT INTO eyeglass_orders
        (patient_id, prescription_id, frame_description,
         lens_type, order_date, due_date, total_amount)
         VALUES (?, ?, ?, ?, ?, ?, ?)"
    );

    $stmt->execute([
        $patient_id,
        $prescription_id,
        $frame,
        $lens,
        $order_date,
        $due_date ?: null,
        $total
    ]);

    json_out([
        'message' => 'Eyeglass order created successfully.',
        'order_id' => db()->lastInsertId()
    ], 201);
}

// PUT: Front desk updates orders.
if ($method === 'PUT') {
    require_front_desk();

    $data = json_in();

    $id = (int)($data['id'] ?? 0);

    $statuses = [
        'pending',
        'processing',
        'ready_for_pickup',
        'completed',
        'cancelled'
    ];

    if ($id <= 0) {
        json_out(['error' => 'Valid order ID is required.'], 422);
    }

    if (
        empty($data['status']) ||
        !in_array($data['status'], $statuses, true)
    ) {
        json_out(['error' => 'Invalid order status.'], 422);
    }

    $stmt = db()->prepare(
        "UPDATE eyeglass_orders
         SET status = ?, due_date = ?
         WHERE id = ?"
    );

    $stmt->execute([
        $data['status'],
        !empty($data['due_date']) ? $data['due_date'] : null,
        $id
    ]);

    $check = db()->prepare(
        'SELECT id FROM eyeglass_orders WHERE id = ?'
    );
    $check->execute([$id]);

    if (!$check->fetch()) {
        json_out(['error' => 'Order not found.'], 404);
    }

    json_out(['message' => 'Eyeglass order updated successfully.']);
}


// DELETE: Front desk deletes orders without payment records.
if ($method === 'DELETE') {
    require_front_desk();

    $data = json_in();
    $id = (int)($data['id'] ?? 0);

    if ($id <= 0) {
        json_out(['error' => 'Valid order ID is required.'], 422);
    }

    // Check whether the order exists.
    $check = db()->prepare(
        'SELECT id FROM eyeglass_orders WHERE id = ?'
    );
    $check->execute([$id]);

    if (!$check->fetch()) {
        json_out(['error' => 'Order not found.'], 404);
    }

    // Protect payment history.
    $paymentCheck = db()->prepare(
        'SELECT COUNT(*) FROM payments WHERE order_id = ?'
    );
    $paymentCheck->execute([$id]);

    if ((int)$paymentCheck->fetchColumn() > 0) {
        json_out([
            'error' => 'This order cannot be deleted because it has payment records.'
        ], 409);
    }

    // Delete the order only if it has no payments.
    $delete = db()->prepare(
        'DELETE FROM eyeglass_orders WHERE id = ?'
    );
    $delete->execute([$id]);

    json_out(['message' => 'Eyeglass order deleted successfully.']);
}


json_out(['error' => 'Method not allowed.'], 405);
