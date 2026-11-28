
<?php
require_once __DIR__ . '/_auth.php';

/**
 * Only optometrists can create, edit, or delete prescriptions.
 */
function require_optometrist(): array
{
    return require_role(['optometrist']);
}

/**
 * Only front desk staff can manage patients, orders, and payments.
 */
function require_front_desk(): array
{
    return require_role(['front_desk']);
}

/**
 * Both authenticated roles can view patient information.
 */
function require_patient_access(): array
{
    return require_role(['optometrist', 'front_desk']);
}
