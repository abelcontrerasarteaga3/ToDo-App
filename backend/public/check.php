<?php
echo json_encode([
    'pdo_mysql' => extension_loaded('pdo_mysql'),
    'ini' => php_ini_loaded_file(),
]);
