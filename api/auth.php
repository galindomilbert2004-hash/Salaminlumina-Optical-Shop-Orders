
<?php
require_once __DIR__ . '/_auth.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $data = json_in();

    $username = trim($data['username'] ?? '');
    $password = $data['password'] ?? '';

    if ($username === '' || $password === '') {
        json_out(['error' => 'Username and password are required.'], 422);
    }

    $stmt = db()->prepare(
        'SELECT id, full_name, username, password_hash, role
         FROM users
         WHERE username = ?
         LIMIT 1'
    );

    $stmt->execute([$username]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        json_out(['error' => 'Invalid username or password.'], 401);
    }

    session_regenerate_id(true);

    $_SESSION['user'] = [
        'id' => $user['id'],
        'full_name' => $user['full_name'],
        'username' => $user['username'],
        'role' => $user['role']
    ];

    json_out([
        'message' => 'Login successful.',
        'user' => $_SESSION['user']
    ]);
}

if ($method === 'GET') {
    if (empty($_SESSION['user'])) {
        json_out(['logged_in' => false]);
    }

    json_out([
        'logged_in' => true,
        'user' => $_SESSION['user']
    ]);
}

if ($method === 'DELETE') {
    $_SESSION = [];
    session_destroy();

    json_out(['message' => 'Logged out successfully.']);
}

json_out(['error' => 'Method not allowed.'], 405);
