
<?php
require_once __DIR__ . '/_db.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function require_login(): array
{
    if (empty($_SESSION['user'])) {
        json_out(['error' => 'Authentication required. Please log in.'], 401);
    }

    return $_SESSION['user'];
}

function require_role(array $allowed_roles): array
{
    $user = require_login();

    if (!in_array($user['role'] ?? '', $allowed_roles, true)) {
        json_out(['error' => 'You do not have permission to perform this action.'], 403);
    }

    return $user;
}
