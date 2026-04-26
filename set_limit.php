<?php
session_start();
require_once 'db_connect.php';
header('Content-Type: text/plain');

// Only admin can set the limit
if (!isset($_SESSION['user_type']) || $_SESSION['user_type'] !== 'admin') {
    echo "error: Access denied.";
    exit;
}

$limit = intval($_POST['limit'] ?? 0);

if ($limit < 1) {
    echo "error: Limit must be at least 1.";
    exit;
}

// Save limit in a settings table
$conn->query("CREATE TABLE IF NOT EXISTS settings (
    setting_key   VARCHAR(50) PRIMARY KEY,
    setting_value VARCHAR(255) NOT NULL
)");

$stmt = $conn->prepare("INSERT INTO settings (setting_key, setting_value)
                        VALUES ('registration_limit', ?)
                        ON DUPLICATE KEY UPDATE setting_value = ?");
$stmt->bind_param("ss", $limit, $limit);

if ($stmt->execute()) {
    echo "success";
} else {
    echo "error: " . $stmt->error;
}

$stmt->close();
$conn->close();
?>