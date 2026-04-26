<?php
session_start();
require_once 'db_connect.php';
header('Content-Type: text/plain');


if (!isset($_SESSION['user_type']) || $_SESSION['user_type'] !== 'admin') {
    echo "error: Access denied."; exit;
}

$student_number = trim($_POST['student_number'] ?? '');

if (empty($student_number)) {
    echo "error: No user specified."; exit;
}


if ($student_number === $_SESSION['student_number']) {
    echo "error: You cannot delete your own account."; exit;
}

$stmt = $conn->prepare("DELETE FROM students WHERE student_number = ?");
$stmt->bind_param("s", $student_number);

if ($stmt->execute() && $stmt->affected_rows > 0) {
    echo "success";
} else {
    echo "error: Could not delete user.";
}

$stmt->close();
$conn->close();
?>