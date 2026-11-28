
<?php
require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

// GET: Both authenticated roles can view payments.
if ($method === 'GET') {
    require_patient_access();

    $order_id = (int)($_GET['order_id'] ?? 0);

    if ($order_id > 0) {
        $stmt = db()->prepare(
            'SELECT id, order_id, amount, payment_date, payment_method
             FROM payments
             WHERE order_id = ?
             ORDER BY payment_date DESC'
        );
        $stmt->execute([$order_id]);

        json_out(['payments' => $stmt->fetchAll()]);
    }

    $stmt = db()->query(
        'SELECT id, order_id, amount, payment_date, payment_method
         FROM payments
         ORDER BY payment_date DESC'
    );

    json_out(['payments' => $stmt->fetchAll()]);
}

// POST: Only front desk can record payments.
if ($method === 'POST') {
    require_front_desk();

    $data = json_in();

    $order_id = (int)($data['order_id'] ?? 0);
    $amount = $data['amount'] ?? null;
    $payment_method = $data['payment_method'] ?? '';

    $allowed_methods = ['cash', 'gcash', 'card'];

    if (
        $order_id <= 0 ||
        !is_numeric($amount) ||
        (float)$amount <= 0 ||
        !in_array($payment_method, $allowed_methods, true)
    ) {
        json_out([
            'error' => 'Valid order ID, positive payment amount, and payment method are required.'
        ], 422);
    }

    $pdo = db();

    try {
        $pdo->beginTransaction();

        // Lock the order while checking its balance.
        $stmt = $pdo->prepare(
            'SELECT id, total_amount
             FROM eyeglass_orders
             WHERE id = ?
             FOR UPDATE'
        );
        $stmt->execute([$order_id]);

        $order = $stmt->fetch();

        if (!$order) {
            $pdo->rollBack();
            json_out(['error' => 'Order not found.'], 404);
        }

        // Calculate payments already received.
        $stmt = $pdo->prepare(
            'SELECT COALESCE(SUM(amount), 0)
             FROM payments
             WHERE order_id = ?'
        );
        $stmt->execute([$order_id]);

        $amount_paid = (float)$stmt->fetchColumn();
        $balance = (float)$order['total_amount'] - $amount_paid;

        if ((float)$amount > $balance) {
            $pdo->rollBack();

            json_out([
                'error' => 'Payment exceeds the remaining balance.',
                'balance_due' => round($balance, 2)
            ], 409);
        }

        // Insert the payment.
        $stmt = $pdo->prepare(
            'INSERT INTO payments
             (order_id, amount, payment_method)
             VALUES (?, ?, ?)'
        );

        $stmt->execute([
            $order_id,
            $amount,
            $payment_method
        ]);

        $payment_id = $pdo->lastInsertId();
        $new_amount_paid = $amount_paid + (float)$amount;
        $new_balance = (float)$order['total_amount'] - $new_amount_paid;

        $pdo->commit();

        json_out([
            'message' => 'Payment recorded successfully.',
            'payment_id' => $payment_id,
            'order_id' => $order_id,
            'amount_paid' => round($new_amount_paid, 2),
            'balance_due' => round($new_balance, 2)
        ], 201);

    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        error_log($e->getMessage());

        json_out(['error' => 'Unable to record payment.'], 500);
    }
}

// DELETE: Only front desk can delete payments.
if ($method === 'DELETE') {
    require_front_desk();

    $data = json_in();
    $id = (int)($data['id'] ?? 0);

    if ($id <= 0) {
        json_out(['error' => 'Valid payment ID is required.'], 422);
    }

    $stmt = db()->prepare(
        'DELETE FROM payments WHERE id = ?'
    );
    $stmt->execute([$id]);

    if ($stmt->rowCount() === 0) {
        json_out(['error' => 'Payment not found.'], 404);
    }

    json_out(['message' => 'Payment deleted successfully.']);
}

json_out(['error' => 'Method not allowed.'], 405);
