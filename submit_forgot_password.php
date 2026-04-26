<?php
require_once 'db_connect.php';
header('Content-Type: text/plain');

$email = trim($_POST['email'] ?? '');

if (empty($email)) {
    echo "error: Please enter your email.";
    exit;
}


$stmt = $conn->prepare("SELECT student_number, full_name FROM students WHERE student_number = ? AND user_type = 'student'");
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    echo "error: Email not found.";
    $stmt->close();
    $conn->close();
    exit;
}

$stmt->close();

// Create table if not exists
$conn->query("CREATE TABLE IF NOT EXISTS password_reset_requests (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    email      VARCHAR(255) NOT NULL,
    status     VARCHAR(20) DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)");

// Save request
$stmt2 = $conn->prepare("INSERT INTO password_reset_requests (email) VALUES (?)");
$stmt2->bind_param("s", $email);
echo $stmt2->execute() ? "success" : "error: " . $stmt2->error;
$stmt2->close();
$conn->close();
?>