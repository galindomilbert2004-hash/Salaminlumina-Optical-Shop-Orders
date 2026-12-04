
<?php
require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

// GET: Both roles can view prescriptions.
if ($method === 'GET') {
    require_patient_access();

    $id = (int)($_GET['id'] ?? 0);

    if ($id > 0) {
        $stmt = db()->prepare(
            'SELECT * FROM eye_prescriptions WHERE id = ?'
        );
        $stmt->execute([$id]);

        $prescription = $stmt->fetch();

        if (!$prescription) {
            json_out(['error' => 'Prescription not found.'], 404);
        }

        json_out(['prescription' => $prescription]);
    }

    // GET: Prescription history for a specific patient.
    $patient_id = (int)($_GET['patient_id'] ?? 0);

    if ($patient_id > 0) {
        $stmt = db()->prepare(
            'SELECT * FROM eye_prescriptions
             WHERE patient_id = ?
             ORDER BY prescription_date DESC, id DESC'
        );

        $stmt->execute([$patient_id]);

        json_out(['prescriptions' => $stmt->fetchAll()]);
    }

    $stmt = db()->query(
        'SELECT * FROM eye_prescriptions ORDER BY id DESC'
    );

    json_out(['prescriptions' => $stmt->fetchAll()]);
}

// POST: Only optometrists can create prescriptions.
if ($method === 'POST') {
    $user = require_optometrist();
    $data = json_in();

    $patient_id = (int)($data['patient_id'] ?? 0);
    $required_fields = [
        'right_sphere',
        'right_cylinder',
        'left_sphere',
        'left_cylinder',
        'prescription_date'
    ];

    if ($patient_id <= 0) {
        json_out(['error' => 'Valid patient ID is required.'], 422);
    }

    foreach ($required_fields as $field) {
        if (!isset($data[$field]) || $data[$field] === '') {
            json_out(['error' => "$field is required."], 422);
        }

        if ($field !== 'prescription_date' &&
            !is_numeric($data[$field])) {
            json_out(['error' => "$field must be numeric."], 422);
        }
    }

    $stmt = db()->prepare(
        'INSERT INTO eye_prescriptions (
            patient_id, optometrist_id,
            right_sphere, right_cylinder, right_axis,
            left_sphere, left_cylinder, left_axis,
            pd, prescription_date, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );

    $stmt->execute([
        $patient_id,
        $user['id'],
        $data['right_sphere'],
        $data['right_cylinder'],
        $data['right_axis'] ?? null,
        $data['left_sphere'],
        $data['left_cylinder'],
        $data['left_axis'] ?? null,
        $data['pd'] ?? null,
        $data['prescription_date'],
        $data['notes'] ?? null
    ]);

    json_out([
        'message' => 'Prescription created successfully.',
        'prescription_id' => db()->lastInsertId()
    ], 201);
}

// PUT: Only optometrists can update prescriptions.
if ($method === 'PUT') {
    require_optometrist();
    $data = json_in();

    $id = (int)($data['id'] ?? 0);

    if ($id <= 0) {
        json_out(['error' => 'Valid prescription ID is required.'], 422);
    }

    $stmt = db()->prepare(
        'UPDATE eye_prescriptions SET
            patient_id = ?,
            right_sphere = ?,
            right_cylinder = ?,
            right_axis = ?,
            left_sphere = ?,
            left_cylinder = ?,
            left_axis = ?,
            pd = ?,
            prescription_date = ?,
            notes = ?
         WHERE id = ?'
    );

    $stmt->execute([
        $data['patient_id'] ?? null,
        $data['right_sphere'] ?? null,
        $data['right_cylinder'] ?? null,
        $data['right_axis'] ?? null,
        $data['left_sphere'] ?? null,
        $data['left_cylinder'] ?? null,
        $data['left_axis'] ?? null,
        $data['pd'] ?? null,
        $data['prescription_date'] ?? null,
        $data['notes'] ?? null,
        $id
    ]);

    if ($stmt->rowCount() === 0) {
        $check = db()->prepare(
            'SELECT id FROM eye_prescriptions WHERE id = ?'
        );
        $check->execute([$id]);

        if (!$check->fetch()) {
            json_out(['error' => 'Prescription not found.'], 404);
        }
    }

    json_out(['message' => 'Prescription updated successfully.']);
}

// DELETE: Only optometrists can delete prescriptions.

// DELETE: Only optometrists can delete prescriptions.
if ($method === 'DELETE') {
    require_optometrist();

    $data = json_in();
    $id = (int)($data['id'] ?? 0);

    if ($id <= 0) {
        json_out(['error' => 'Valid prescription ID is required.'], 422);
    }

    // Check whether an eyeglass order uses this prescription.
    $check = db()->prepare(
        'SELECT id FROM eyeglass_orders WHERE prescription_id = ? LIMIT 1'
    );
    $check->execute([$id]);

    if ($check->fetch()) {
        json_out([
            'error' => 'Cannot delete this prescription because it is linked to an eyeglass order.'
        ], 409);
    }

    $stmt = db()->prepare(
        'DELETE FROM eye_prescriptions WHERE id = ?'
    );
    $stmt->execute([$id]);

    if ($stmt->rowCount() === 0) {
        json_out(['error' => 'Prescription not found.'], 404);
    }

    json_out(['message' => 'Prescription deleted successfully.']);
}
