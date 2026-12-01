
<?php
require_once __DIR__ . '/_auth.php';

// Temporary one-time staging password update.
// Delete this file immediately after successful use.

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed.'], 405);
}

// Accept requests only from the SalaminLumina staging website.
$allowed_origin = 'https://3a-galindo-dev.aws-deployhost.online';

if (($_SERVER['HTTP_ORIGIN'] ?? '') !== $allowed_origin) {
    json_out(['error' => 'Invalid request origin.'], 403);
}

// Only the authenticated optometrist may run this operation.
$user = require_role(['optometrist']);

if (($user['username'] ?? '') !== 'optometrist1') {
    json_out(['error' => 'Not authorized.'], 403);
}

$data = json_in();
$current_password = $data['current_password'] ?? '';

if (!is_string($current_password) || $current_password === '') {
    json_out(['error' => 'Current password is required.'], 422);
}

$pdo = db();

// Verify the currently logged-in optometrist's password.
$stmt = $pdo->prepare(
    'SELECT password_hash FROM users WHERE id = ? LIMIT 1'
);
$stmt->execute([$user['id']]);
$current_user = $stmt->fetch();

if (
    !$current_user ||
    !password_verify($current_password, $current_user['password_hash'])
) {
    json_out(['error' => 'Current password is incorrect.'], 401);
}

// New demo passwords supplied through the authenticated HTTPS request.
$accounts = [
    [
        'username' => 'optometrist1',
        'role' => 'optometrist',
        'password' => $data['optometrist_password'] ?? ''
    ],
    [
        'username' => 'frontdesk1',
        'role' => 'front_desk',
        'password' => $data['frontdesk_password'] ?? ''
    ]
];

foreach ($accounts as $account) {
    if (
        !is_string($account['password']) ||
        strlen($account['password']) < 8
    ) {
        json_out(['error' => 'Both new passwords must contain at least 8 characters.'], 422);
    }
}

try {
    $pdo->beginTransaction();

    $check = $pdo->prepare(
        'SELECT id, role FROM users WHERE username = ? LIMIT 1'
    );

    $update = $pdo->prepare(
        'UPDATE users SET password_hash = ? WHERE id = ?'
    );

    foreach ($accounts as $account) {
        $check->execute([$account['username']]);
        $target = $check->fetch();

        if (!$target || $target['role'] !== $account['role']) {
            throw new RuntimeException(
                'Expected demo account was not found or has an unexpected role.'
            );
        }

        $hash = password_hash($account['password'], PASSWORD_DEFAULT);
        $update->execute([$hash, $target['id']]);
    }

    $pdo->commit();

    json_out([
        'success' => true,
        'message' => 'Both demo account passwords were updated successfully.'
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    throw $e;
}
