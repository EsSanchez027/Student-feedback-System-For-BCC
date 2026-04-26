<?php
session_start();
require_once 'db_connect.php';
header('Content-Type: application/json');

// Create settings table if not exists
$conn->query("CREATE TABLE IF NOT EXISTS settings (
    setting_key   VARCHAR(50) PRIMARY KEY,
    setting_value VARCHAR(255) NOT NULL
)");

// Get limit
$result = $conn->query("SELECT setting_value FROM settings WHERE setting_key = 'registration_limit'");
$limit  = ($result && $result->num_rows > 0) ? (int)$result->fetch_assoc()['setting_value'] : null;

// Get current student count (exclude admins)
$countResult = $conn->query("SELECT COUNT(*) as total FROM students WHERE user_type = 'student'");
$count       = $countResult ? (int)$countResult->fetch_assoc()['total'] : 0;

// Get all users for manage users table (admin only)
$users = [];
if (isset($_SESSION['user_type']) && $_SESSION['user_type'] === 'admin') {
    $usersResult = $conn->query("SELECT student_number, full_name, email, user_type,  is_active, created_at FROM students ORDER BY created_at DESC");
    while ($row = $usersResult->fetch_assoc()) {
        $users[] = $row;
    }
}

echo json_encode([
    'limit' => $limit,
    'count' => $count,
    'users' => $users
]);

$conn->close();
?>