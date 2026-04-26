<?php
session_start();
require_once 'db_connect.php';
header('Content-Type: application/json');

if (!isset($_SESSION['user_type']) || $_SESSION['user_type'] !== 'admin') {
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$conn->query("CREATE TABLE IF NOT EXISTS password_reset_requests (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    email      VARCHAR(255) NOT NULL,
    status     VARCHAR(20) DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)");

$result = $conn->query("SELECT * FROM password_reset_requests ORDER BY created_at DESC");
$rows = [];
while ($row = $result->fetch_assoc()) $rows[] = $row;

echo json_encode(['success' => true, 'data' => $rows]);
$conn->close();
?>