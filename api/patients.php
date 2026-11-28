
<?php
require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

/*
|--------------------------------------------------------------------------
| GET - View all patients
|--------------------------------------------------------------------------
*/
if ($method === 'GET') {
    require_patient_access();

    $stmt = db()->query(
        'SELECT id, first_name, last_name, date_of_birth, sex,
                phone, address, created_at
         FROM patients
         ORDER BY id DESC'
    );

    json_out([
        'patients' => $stmt->fetchAll()
    ]);
}

/*
|--------------------------------------------------------------------------
| POST - Add a patient
|--------------------------------------------------------------------------
*/
if ($method === 'POST') {
    require_front_desk();

    $data = json_in();

    $first_name = trim($data['first_name'] ?? '');
    $last_name = trim($data['last_name'] ?? '');
    $date_of_birth = $data['date_of_birth'] ?? '';
    $sex = $data['sex'] ?? '';
    $phone = trim($data['phone'] ?? '');
    $address = trim($data['address'] ?? '');

    if ($first_name === '' || $last_name === '') {
        json_out([
            'error' => 'First name and last name are required.'
        ], 422);
    }

    if ($sex !== '' && !in_array($sex, ['Male', 'Female', 'Other'], true)) {
        json_out(['error' => 'Invalid sex value.'], 422);
    }

    $stmt = db()->prepare(
        'INSERT INTO patients
         (first_name, last_name, date_of_birth, sex, phone, address)
         VALUES (?, ?, ?, ?, ?, ?)'
    );

    $stmt->execute([
        $first_name,
        $last_name,
        $date_of_birth !== '' ? $date_of_birth : null,
        $sex !== '' ? $sex : null,
        $phone !== '' ? $phone : null,
        $address !== '' ? $address : null
    ]);

    json_out([
        'message' => 'Patient created successfully.',
        'patient_id' => db()->lastInsertId()
    ], 201);
}

/*
|--------------------------------------------------------------------------
| PUT - Update a patient
|--------------------------------------------------------------------------
*/
if ($method === 'PUT') {
    require_front_desk();

    $data = json_in();

    $id = (int)($data['id'] ?? 0);

    if ($id <= 0) {
        json_out(['error' => 'Valid patient ID is required.'], 422);
    }

    $first_name = trim($data['first_name'] ?? '');
    $last_name = trim($data['last_name'] ?? '');

    if ($first_name === '' || $last_name === '') {
        json_out([
            'error' => 'First name and last name are required.'
        ], 422);
    }

    $sex = $data['sex'] ?? '';

    if ($sex !== '' && !in_array($sex, ['Male', 'Female', 'Other'], true)) {
        json_out(['error' => 'Invalid sex value.'], 422);
    }

    $stmt = db()->prepare(
        'UPDATE patients
         SET first_name = ?, last_name = ?, date_of_birth = ?,
             sex = ?, phone = ?, address = ?
         WHERE id = ?'
    );

    $stmt->execute([
        $first_name,
        $last_name,
        !empty($data['date_of_birth']) ? $data['date_of_birth'] : null,
        $sex !== '' ? $sex : null,
        trim($data['phone'] ?? '') ?: null,
        trim($data['address'] ?? '') ?: null,
        $id
    ]);

    if ($stmt->rowCount() === 0) {
        $check = db()->prepare('SELECT id FROM patients WHERE id = ?');
        $check->execute([$id]);

        if (!$check->fetch()) {
            json_out(['error' => 'Patient not found.'], 404);
        }
    }

    json_out(['message' => 'Patient updated successfully.']);
}

/*
|--------------------------------------------------------------------------
| DELETE - Delete a patient
|--------------------------------------------------------------------------
*/
if ($method === 'DELETE') {
    require_front_desk();

    $data = json_in();
    $id = (int)($data['id'] ?? 0);

    if ($id <= 0) {
        json_out(['error' => 'Valid patient ID is required.'], 422);
    }

    try {
        $stmt = db()->prepare('DELETE FROM patients WHERE id = ?');
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            json_out(['error' => 'Patient not found.'], 404);
        }

        json_out([
            'message' => 'Patient deleted successfully.'
        ]);

    } catch (PDOException $e) {
        json_out([
            'error' => 'This patient cannot be deleted because they may have related prescriptions or orders.'
        ], 409);
    }
}

json_out(['error' => 'Method not allowed.'], 405);
